"""核对论文引用和中国专利。默认预览，--apply 写入网站，--menu 可添加学术服务。"""
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import socket
import sys
import time
import unicodedata
from urllib.parse import parse_qs, quote, urlencode, urlsplit

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'publication-monitor.json').read_text(encoding='utf-8'))
PROFILE = CONFIG['google_scholar_url']
USER = parse_qs(urlsplit(PROFILE).query)['user'][0]
BIB = ROOT / 'content/publications.bib'
STATS = ROOT / 'content/scholar.json'
OUT = ROOT / 'tmp'


def normalize(text):
    return ''.join(c for c in unicodedata.normalize('NFKD', text).casefold() if c.isalnum())


def fetch(url, proxy):
    args = ['curl.exe' if os.name == 'nt' else 'curl',
            '--fail', '--silent', '--show-error', '--location', '--proto', '=https',
            '--retry', '2', '--retry-max-time', '65', '--max-time', '45', '--max-filesize', '8000000']
    if proxy:
        args.extend(['--proxy', proxy])
    if os.name == 'nt':
        args.append('--ssl-revoke-best-effort')
    try:
        return subprocess.check_output([*args, url])
    except subprocess.CalledProcessError as error:
        raise ValueError(f'{urlsplit(url).hostname} 请求失败（curl {error.returncode}），请稍后重试或检查代理。') from error


def scholar_stats(soup, day):
    def number(node):
        value = node.get_text(strip=True).replace(',', '').replace('\u202f', '').replace('\xa0', '')
        if not value.isdecimal():
            raise ValueError('Scholar 指标不是数字，请检查保存的页面。')
        return int(value)

    # The first numeric column is All, the second covers only recent years.
    rows = soup.select('#gsc_rsb_st tbody tr')
    if len(rows) != 3 or not all(row.select_one('.gsc_rsb_std') for row in rows):
        raise ValueError('缺少完整的 Scholar 个人指标。请保存包含右侧统计的完整主页。')
    if 'hindex' not in normalize(rows[1].get_text()).replace('指數', '指数').replace('指数', 'index') or 'i10' not in normalize(rows[2].get_text()):
        raise ValueError('无法识别 Scholar 指标顺序。')
    total, h, i10 = [number(row.select_one('.gsc_rsb_std')) for row in rows]
    years = [number(n) for n in soup.select('.gsc_md_hist_b .gsc_g_t')]
    counts = [number(n) for n in soup.select('.gsc_md_hist_b .gsc_g_al')]
    if (not years or len(years) != len(counts) or years != sorted(set(years))
            or years[0] < 1900 or years[-1] > day.year or total < max(h*h, i10*10)):
        raise ValueError('年度引用图或个人指标不完整，已保留原数据。')
    return dict(profile=PROFILE, updated=day.isoformat(), citations=total, hIndex=h,
                i10Index=i10, yearlyCitations=dict(zip(map(str, years), counts)))


def read_scholar(html, day):
    soup = BeautifulSoup(html, 'html.parser')
    rows = soup.select('tr.gsc_a_tr')
    more = soup.select_one('#gsc_bpf_more')
    if not rows or not more or not more.has_attr('disabled'):
        raise ValueError('列表不完整。请在公开主页展开全部论文后保存 HTML，或检查是否出现验证页。')
    papers = {}
    for row in rows:
        link = row.select_one('a.gsc_a_at')
        count = row.select_one('.gsc_a_ac')
        if not link or count is None:
            raise ValueError('无法识别 Scholar 页面结构。')
        query = parse_qs(urlsplit(link.get('href', '')).query)
        article_id = query.get('citation_for_view', [''])[0]
        if not article_id.startswith(USER + ':'):
            raise ValueError('作者 ID 与项目配置不符。')
        title = link.get_text(' ', strip=True)
        key = normalize(title)
        raw = count.get_text(strip=True).replace(',', '')
        if not key or (raw and not raw.isdecimal()):
            raise ValueError('无法识别论文标题或引用数。')
        info = [node.get_text(' ', strip=True) for node in row.select('.gs_gray')]
        papers.setdefault(key, []).append((title, int(raw or 0), info, article_id))
    return papers, scholar_stats(soup, day)


def compare(bib, papers):
    entries = list(re.finditer(r'(?ms)^@\w+\{([^,]+),.*?^\}', bib))
    if not entries or len(entries) != len(re.findall(r'(?m)^@\w+\{', bib)):
        raise ValueError('请检查 publications.bib 条目格式。')
    updates, matched, problems = [], set(), []
    for entry in entries:
        title = re.search(r'(?m)^\s*title\s*=\s*\{(.+)\},?\s*$', entry[0])
        citations = re.search(r'(?m)^[ \t]*citations\s*=\s*\{(\d+)\}', entry[0])
        key = normalize(title[1]) if title else ''
        if len(papers.get(key, [])) != 1 or key in matched:
            problems.append(entry[1])
            continue
        matched.add(key)
        new = papers[key][0][1]
        if not citations:
            if re.search(r'(?im)^\s*citations\s*=', entry[0]):
                problems.append(f'{entry[1]} 引用字段格式异常')
                continue
            offset = entry.start() + entry[0].index('\n') + 1
            updates.append((offset, offset, entry[1], None, new))
            continue
        old = int(citations[1])
        if new < old:
            problems.append(f'{entry[1]} 引用下降 {old} → {new}')
        elif new != old:
            start, end = citations.span(1)
            updates.append((entry.start() + start, entry.start() + end, entry[1], old, new))
    return matched, updates, problems


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, help='本地 Scholar 主页 HTML')
    parser.add_argument('--date', type=dt.date.fromisoformat, help='快照日期 YYYY-MM-DD')
    parser.add_argument('--proxy', help='仅用于本次访问的本机代理')
    parser.add_argument('--apply', action='store_true', help='写入通过核对的引用、日期和专利记录')
    only = parser.add_mutually_exclusive_group()
    only.add_argument('--patents-only', action='store_true', help='只同步专利')
    only.add_argument('--scholar-only', action='store_true', help='只同步论文引用')
    args = parser.parse_args(argv)
    if args.patents_only and (args.input or args.date):
        parser.error('--input 和 --date 仅适用于 Scholar')
    if args.date and not args.input:
        parser.error('--date 仅用于本地快照')
    if args.input and args.apply and not args.date:
        parser.error('写入本地快照时请用 --date 指定快照日期')
    day = args.date or dt.date.today()
    if day > dt.date.today():
        parser.error('快照日期不能晚于今天')
    OUT.mkdir(exist_ok=True)
    failed = []
    for name, skip, task in [('scholar', args.patents_only, sync_scholar),
                             ('patents', args.scholar_only, sync_patents)]:
        if skip:
            continue
        report = OUT / f'{name}-review.txt'
        report.write_text('正在核对，本次尚未完成。\n', encoding='utf-8-sig')
        try:
            changes = task(args, day) if name == 'scholar' else task(args)
            if args.apply:
                write_changes(changes)
            message = ('已写入' if args.apply else '预览，拟修改') + f' {len(changes)} 个网站文件。'
        except (ValueError, OSError, subprocess.CalledProcessError, KeyError) as error:
            failed.append(name)
            message = f'同步失败，请检查：{error}'
        print(f'{name}: {message}')
        with report.open('a', encoding='utf-8') as file:
            file.write(message + '\n')
    if failed:
        retry = '、'.join('2（论文）或 6（导入网页）' if name == 'scholar' else '3（专利）' for name in failed)
        raise ValueError('以下来源未完成：' + ', '.join(failed) + '。其他来源独立处理。请查看 tmp 下的报告，稍后可单独重试菜单 ' + retry + '。')


def sync_scholar(args, day):
    url = 'https://scholar.google.com/citations?' + urlencode({'user': USER, 'hl': 'en', 'pagesize': 100})
    html = args.input.read_bytes() if args.input else fetch(url, args.proxy)
    papers, stats = read_scholar(html, day)
    bib = BIB.read_bytes().decode('utf-8')
    matched, updates, problems = compare(bib, papers)
    pending = [paper for key, group in papers.items() if key not in matched for paper in group]
    report = [f'Scholar 匹配 {len(matched)} 篇，引用变化 {len(updates)} 篇，待核对 {len(pending)} 条。']
    report.append(f"总引用 {stats['citations']}，h-index {stats['hIndex']}，i10-index {stats['i10Index']}。")
    report.append('年度引用：' + '，'.join(f'{y} 年 {n} 次' for y, n in stats['yearlyCitations'].items()))
    if STATS.exists():
        previous = json.loads(STATS.read_text(encoding='utf-8'))
        if day < dt.date.fromisoformat(previous['updated']):
            problems.append('快照早于上次同步日期')
        if stats['citations'] < previous['citations']:
            problems.append('总引用数下降，请先核对个人主页')
        if not previous['yearlyCitations'].keys() <= stats['yearlyCitations'].keys():
            problems.append('年度引用图缺少之前的年份')
    report += [f'{key}: {old if old is not None else "未填"} → {new}' for _, _, key, old, new in updates]
    report += ['请人工核对：' + problem for problem in problems]
    for title, count, info, article_id in pending:
        details = urlencode({'view_op': 'view_citation', 'user': USER, 'citation_for_view': article_id})
        report += ['', title, *info, f'引用 {count}', 'https://scholar.google.com/citations?' + details]
    (OUT / 'scholar-review.txt').write_text('\n'.join(report) + '\n', encoding='utf-8-sig')
    print('\n'.join(report))
    if problems:
        raise ValueError('Scholar 数据有差异，请查看 tmp/scholar-review.txt。已保留原数据。')
    changes = {}
    metrics = json.dumps(stats, indent=2, ensure_ascii=False) + '\n'
    if not STATS.exists() or STATS.read_text(encoding='utf-8') != metrics:
        changes[STATS] = metrics
    if updates:
        newline = '\r\n' if '\r\n' in bib else '\n'
        for start, end, _, old, new in reversed(updates):
            value = str(new) if old is not None else f'  citations = {{{new}}},{newline}'
            bib = bib[:start] + value + bib[end:]
        changes = {BIB: bib, **changes}
    return changes


GP = 'https://patents.google.com'
PAT = CONFIG['patents']
APP = re.compile(r'(?<!\d)(?:CN)?(20\d{10})\.?([\dxX])(?!\d)')


def application(text):
    found = APP.findall(text)
    if len(found) != 1:
        raise ValueError(f'申请号缺失或不唯一：{text[:50]}')
    digits, check = found[0]
    return f'CN{digits}.{check.upper()}'


def patent_search(get):
    # Google Patents embeds the search page's own query string in the request.
    query = urlencode(dict(inventor=PAT['inventor'], assignee=PAT['assignee'],
                           country='CN', num=100, sort='new'))
    data = json.loads(get(GP + '/xhr/query?' + urlencode({'url': query, 'exp': ''})))
    try:
        results = data['results']
        numbers = [hit['patent']['publication_number']
                   for group in results['cluster'] for hit in group['result']]
        if (not numbers or results['total_num_pages'] != 1 or results['num_page'] != 0
                or len(set(numbers)) != results['total_num_results']
                or not all(re.fullmatch(r'CN\d{9}[AB]', n) for n in numbers)):
            raise ValueError('专利结果为空、不完整或超过单页 100 条，请核对。')
        return numbers
    except (KeyError, TypeError) as error:
        raise ValueError('无法识别 Google Patents 检索结果。') from error


def patent_record(html, number):
    page = BeautifulSoup(html.decode('utf-8'), 'html.parser')
    def field(selector):
        node = page.select_one(selector)
        if not node or not node.get_text(strip=True):
            raise ValueError(f'{number} 缺少 {selector}')
        return node.get_text(' ', strip=True)

    if field('dd[itemprop=publicationNumber]') != number:
        raise ValueError(f'{number} 详情页公开号不符。')
    inventors = [n.get_text(strip=True) for n in page.select('dd[itemprop=inventor]')]
    assignees = {n.get_text(' ', strip=True) for n in page.select('dd[itemprop=assigneeOriginal]')}
    if not inventors or not assignees or len(set(inventors)) != len(inventors):
        raise ValueError(f'{number} 申请人或发明人名单异常。')
    filing = dt.date.fromisoformat(field('time[itemprop=filingDate]'))
    published = dt.date.fromisoformat(field('time[itemprop=publicationDate]'))
    if not filing <= published <= dt.date.today():
        raise ValueError(f'{number} 日期异常。')
    versions = {n.get_text(strip=True) for n in page.select('dd[itemprop=directAssociations] [itemprop=publicationNumber]')}
    granted = any(n.get_text(strip=True) == 'granted' for n in page.select('dd[itemprop=events] [itemprop=type]'))
    return dict(number=number, app=application(field('dd[itemprop=applicationNumber]')),
                title=field('article > span[itemprop=title]'), inventors=inventors,
                assignees=assignees, filing=filing, published=published,
                versions=versions, granted=granted)


def patent_catalog(get, known, report):
    records = {}
    for number in patent_search(get):
        def detail(code, lang='zh'):
            return patent_record(get(f'{GP}/patent/{code}/{lang}'), code)

        record = detail(number)
        app = record['app']
        people = record['inventors']
        if (PAT['inventor'] not in people or
                not record['assignees'].intersection([PAT['assignee'], *CONFIG['trusted_affiliations']])
                or (app not in known and not set(people).intersection(PAT['teachers']))):
            report.append(f'身份待核对，已跳过 {app} {GP}/patent/{number}/zh')
            continue
        if app in records:
            raise ValueError(f'{app} 多条结果指向同一申请，需复核。')
        # Never infer a grant from the search result's ACTIVE or Pending labels.
        pub, grant = number[:-1] + 'A', number[:-1] + 'B'
        if number == grant or grant in record['versions'] or record['granted']:
            other = detail(grant if number == pub else pub)
            a, b = (record, other) if number == pub else (other, record)
            if (not b['granted'] or grant not in a['versions'] or pub not in b['versions']
                    or a['published'] > b['published']
                    or any(a[k] != b[k] for k in ('app', 'filing', 'inventors', 'assignees'))):
                raise ValueError(f'{app} 授权公告与公开文本不一致。')
            record = a
            record['grant'] = grant
        if app not in known:
            english = detail(pub, 'en')
            if any(record[k] != english[k] for k in ('app', 'filing', 'inventors')):
                raise ValueError(f'{app} 中英文详情不一致。')
            record['en_title'] = english['title']
        records[app] = record
    if known and not known.intersection(records):
        raise ValueError('没有匹配到任何已有申请号，请核对搜索条件。')
    return records


def patent_content(r, lang):
    app, pub, grant = r['app'], r['number'], r.get('grant')
    link = f"{GP}/patent/{grant or pub}/{lang}"
    if lang == 'zh':
        status = f'授权公告号 {grant}' if grant else f'公开号 {pub}'
        return f'申请号 {app} · {status} · [专利链接]({link})'
    status = f'Grant {grant}' if grant else f'Publication {pub}'
    return f'Application {app} · {status} · [Patent link]({link})'


def sync_patents(args):
    try:
        import tomlkit
    except ImportError as error:
        raise ValueError('请先运行 python -m pip install tomlkit') from error
    paths = {'zh': ROOT / 'content_zh/patents.toml', 'en': ROOT / 'content/patents.toml'}
    originals = {lang: path.read_bytes().decode('utf-8') for lang, path in paths.items()}
    try:
        docs = {lang: tomlkit.parse(text) for lang, text in originals.items()}
    except tomlkit.exceptions.ParseError as error:
        raise ValueError(f'专利 TOML 格式错误：{error}') from error
    indexes = {}
    for lang, doc in docs.items():
        items = doc.get('items', [])
        indexes[lang] = {application(item.get('content', '')): item for item in items}
        if not items or len(indexes[lang]) != len(items):
            raise ValueError(f'{lang} 专利清单为空或申请号重复。')
    zh, en = indexes['zh'], indexes['en']
    if zh.keys() != en.keys():
        raise ValueError('中英文申请号不一致，请先核对两个 patents.toml。')
    names = {}
    for key in zh:
        cn = zh[key]['subtitle'].split('、')
        english = en[key]['subtitle'].split(', ')
        if len(cn) == len(english):
            for name, roman in zip(cn, english):
                names.setdefault(name, set()).add(roman)
    translations = {k: next(iter(v)) for k, v in names.items() if len(v) == 1}
    translations.update(PAT['name_overrides'])
    report = []

    def get(url):
        time.sleep(0.35)
        return fetch(url, args.proxy)

    records = patent_catalog(get, set(zh), report)
    for app in sorted(zh.keys() - records.keys()):
        report.append(f'本次未查到，保留原记录：{app}')
    added = 0
    for app, r in sorted(records.items(), key=lambda pair: pair[1]['filing']):
        people, filing = r['inventors'], r['filing']
        dates = {'zh': f'{filing.year}年{filing.month}月{filing.day}日',
                 'en': f'{filing:%B} {filing.day}, {filing.year}'}
        if app not in zh:
            missing = [name for name in people if name not in translations]
            if missing:
                report.append(f"请补充 name_overrides 后重跑：{app} {'、'.join(missing)} {GP}/patent/{r['number']}/zh")
                continue
            prior = people[:people.index(PAT['inventor'])]
            student = bool(prior) and set(prior).issubset(PAT['teachers'])
            for lang, doc in docs.items():
                item = tomlkit.table()
                item['title'] = r['title'] if lang == 'zh' else r['en_title']
                item['subtitle'] = '、'.join(people) if lang == 'zh' else ', '.join(translations[p] for p in people)
                item['date'] = dates[lang]
                if student:
                    item['student_first'] = True
                item['content'] = patent_content(r, lang)
                item.add(tomlkit.nl())
                doc['items'].insert(0, item)
            added += 1
            report.append(f"新增 {app} {r['title']}，请核对英文名及学生一作。")
        else:
            if zh[app]['subtitle'] != '、'.join(people):
                report.append(f"{app} 保留网站姓名，公开记录为 {'、'.join(people)}")
            if zh[app]['title'] != r['title']:
                report.append(f"{app} 保留网站标题，公开记录为 {r['title']}")
            for lang in paths:
                item = indexes[lang][app]
                current = item['content']
                # Only replace the managed line. Preserve manual notes and never downgrade a grant.
                if current == patent_content(r, lang):
                    continue
                if current == patent_content({**r, 'grant': None}, lang) and r.get('grant'):
                    item['content'] = patent_content(r, lang)
                    report.append(f"{app} 新增授权公告 {r['grant']} ({lang})")
                else:
                    report.append(f"{app} 保留自定义内容，请核对 {lang}：{patent_content(r, lang)}")
        report.append(f"{app} 申请日 {filing}，公开日 {r['published']}，{GP}/patent/{r.get('grant') or r['number']}/zh")
    report.insert(0, f'Google Patents 核对 {len(records)} 项，新增 {added} 项，含授权公告 {sum("grant" in r for r in records.values())} 项。')
    (OUT / 'patents-review.txt').write_text('\n'.join(report) + '\n', encoding='utf-8-sig')
    print('\n'.join(report))
    changes = {}
    for lang, doc in docs.items():
        value = tomlkit.dumps(doc).replace('\r\n', '\n')
        if '\r\n' in originals[lang]:
            value = value.replace('\n', '\r\n')
        if len(tomlkit.parse(value)['items']) != len(zh) + added:
            raise ValueError('专利条目数量校验失败。')
        if value != originals[lang]:
            changes[paths[lang]] = value
    return changes


def write_changes(changes):
    # Stage all languages before changing either. Roll back an interrupted pair.
    originals = {path: path.read_bytes() if path.exists() else None for path in changes}
    staged, written = {}, []
    try:
        for path, value in changes.items():
            temp = path.with_suffix(path.suffix + '.sync-tmp')
            with temp.open('xb') as file:
                staged[path] = temp
                file.write(value.encode('utf-8'))
        for path, temp in staged.items():
            temp.replace(path)
            written.append(path)
    except OSError:
        for path in written:
            if originals[path] is None:
                path.unlink(missing_ok=True)
            else:
                path.write_bytes(originals[path])
        raise
    finally:
        for temp in staged.values():
            temp.unlink(missing_ok=True)


SERVICE_FILES = {'zh': 'content_zh/services.toml', 'en': 'content/services.toml'}
SERVICE_ROLES = {
    '1': {'zh': '期刊审稿', 'en': 'Journal Reviewer'},
    '2': {'zh': '会议审稿', 'en': 'Conference Reviewer'},
    '3': {'zh': 'TPC Member', 'en': 'Technical Program Committee Member'},
    '4': {'zh': 'Workshop Co-Chair', 'en': 'Workshop Co-Chair'},
}


def service_keys(text):
    # Compare visible names, including a conference abbreviation with its year.
    link = re.fullmatch(r'\[(.+)\]\(.+\)', text)
    name = unicodedata.normalize('NFKC', link[1] if link else text)
    keys = {normalize(name)}
    for short in re.findall(r'\(([^()]*\b(?:19|20)\d\d)\)', name):
        if re.search('[a-zA-Z]', short):
            keys.add(normalize(short))
    for key in list(keys):
        if re.fullmatch(r'ieee[a-z]+(?:19|20)\d\d', key):
            keys.add(key[4:])
    return keys


def service_changes(role, english, chinese='', url=''):
    import tomlkit

    names = {'en': english.strip(), 'zh': chinese.strip() or english.strip()}
    if role not in SERVICE_ROLES or any(not normalize(n) or re.search(r'[\[\]<>\\\x00-\x1f]', n) for n in names.values()):
        raise ValueError('请选有效类别，填写单行纯文本名称，链接请单独填写。')
    url = url.strip()
    if url:
        parts = urlsplit(url)
        if (parts.scheme not in ('https', 'http') or not parts.hostname or parts.username is not None
                or re.search(r'[\s<>\\\x00-\x1f]', url)):
            raise ValueError('请填写完整的公开 http 或 https 网址，也可以留空。')
        url = quote(url, safe=":/?#[]@!$&'*+,;=%~-._")

    changes, positions = {}, []
    for lang, filename in SERVICE_FILES.items():
        path = ROOT / filename
        original = path.read_bytes().decode('utf-8')
        title = SERVICE_ROLES[role][lang]
        try:
            doc = tomlkit.parse(original.replace('\r\n', '\n'))
        except tomlkit.exceptions.ParseError as error:
            raise ValueError(f'{filename} 格式错误，请先检查。') from error
        items = doc.get('items')
        if not isinstance(items, tomlkit.items.AoT):
            raise ValueError(f'{filename} 缺少学术服务列表。')
        matches = [item for item in items if item.get('title') == title]
        create_group = not matches and role == '2'
        if create_group:
            item = tomlkit.table()
            item['title'] = title
            item['level'] = '会议服务' if lang == 'zh' else 'Conference Service'
            items.insert(1, item)
            if doc.get('description') == '期刊审稿、会议组织和技术程序委员会服务。':
                doc['description'] = '期刊与会议审稿、会议组织和技术程序委员会服务。'
        elif len(matches) == 1:
            item = matches[0]
        else:
            raise ValueError(f'{filename} 中的 {title} 分组缺失或重复，请先核对。')
        existing = item.get('content', '').rstrip()
        lines = existing.splitlines()
        keys = service_keys(names[lang])
        for i, line in enumerate(lines, 1):
            row = re.fullmatch(r'(\d+)\.\s+(.+)', line)
            if not row or int(row[1]) != i:
                raise ValueError(f'请检查 {filename} 中 {title} 的第 {i} 行编号。')
            if keys & service_keys(row[2]):
                raise ValueError(f'{title} 已有这项服务，未重复添加。原记录为 {line}')
        positions.append(len(lines) + 1)
        label = f'[{names[lang]}]({url})' if url else names[lang]
        lines.append(f'{positions[-1]}. {label}')
        content = '\n'.join(lines) + '\n'
        # TOML strips the first newline after the opening triple quote.
        item['content'] = tomlkit.string('\n' + content, multiline=True)
        if create_group:
            item.add(tomlkit.nl())
        value = tomlkit.dumps(doc)
        parsed = tomlkit.parse(value)
        if [entry.get('content') for entry in parsed['items'] if entry.get('title') == title] != [content]:
            raise ValueError(f'{filename} 写入前校验失败。')
        changes[path] = value.replace('\n', '\r\n') if '\r\n' in original else value
    if positions[0] != positions[1]:
        raise ValueError('中英文分组已有条数不一致，请先核对两份 services.toml。')
    return changes


def add_service():
    print('新增学术服务（只写入本地）\n1  期刊审稿\n2  会议审稿\n3  TPC 成员\n4  Workshop 联合主席\n0  取消')
    role = input('请选择服务类别：').strip()
    if role in ('', '0'):
        return
    if role not in SERVICE_ROLES:
        raise ValueError('请选择 1 至 4。')
    prompt = '期刊英文名' if role == '1' else '会议英文名或简称（请包含年份）'
    english = input(prompt + '，直接回车取消：').strip()
    if not english:
        return
    chinese = input('中文页面显示名称（回车沿用英文）：').strip() or english
    url = input('公开官网链接（可留空，请勿粘贴私人审稿邀请链接）：').strip()
    changes = service_changes(role, english, chinese, url)
    print(f"中文 · {SERVICE_ROLES[role]['zh']} · {chinese}")
    print(f"英文 · {SERVICE_ROLES[role]['en']} · {english}")
    if url:
        print(url)
    if input('确认写入中英文页面？输入 Y 确认，回车取消：').strip().lower() != 'y':
        print('已取消，未修改文件。')
        return
    write_changes(changes)
    print('中英文服务已保存到本地。再次运行选 5 可检查并发布。')


SYNC_FILES = ['content/publications.bib', 'content/scholar.json',
              'content/patents.toml', 'content_zh/patents.toml', *SERVICE_FILES.values()]


def git(*args):
    options = ['-c', 'core.safecrlf=false'] if args[0] == 'diff' else []
    return subprocess.check_output(['git', *options, *args], cwd=ROOT).decode('utf-8').strip()


def proxy_options():
    # Use the existing local VPN only when its HTTP port is listening.
    if 'SITE_PROXY' in os.environ:
        return ['--proxy', os.environ['SITE_PROXY']] if os.environ['SITE_PROXY'] else []
    try:
        with socket.create_connection(('127.0.0.1', 7890), timeout=0.5):
            return ['--proxy', 'http://127.0.0.1:7890']
    except OSError:
        return []


def website_file(path):
    # Opt-in site releases include only the site's code, content, and public images.
    return (path in ('MAINTENANCE.md', 'publication-monitor.json', 'update-website.cmd',
                     'scripts/sync-scholar.py', 'scripts/check-publications.mjs',
                     'scripts/extract-pdf-previews.py', 'scripts/testdata/crossref-sample.json')
            or re.fullmatch(r'src/[\w/\[\].-]+\.(?:tsx?|css)', path)
            or re.fullmatch(r'content(?:_zh)?/[\w-]+\.(?:toml|md|bib|json)', path)
            or re.fullmatch(r'public/(?:papers|news)/[\w.-]+\.(?:jpe?g|png|webp|svg)', path))


def publish_data(release=False):
    if git('branch', '--show-current') != 'main':
        raise ValueError('仅支持从 main 发布。')
    if git('diff', '--cached', '--name-only'):
        raise ValueError('暂存区已有文件，请先处理原来的提交。')
    new = git('ls-files', '--others', '--exclude-standard').splitlines()
    changed = git('diff', '--name-only').splitlines() + new
    if not release and (set(changed) - set(SYNC_FILES) or new):
        raise ValueError('有同步数据以外的改动。若要发布整版，请选 7 核对文件。未提交、未推送。')
    if release:
        unexpected = [p for p in changed if not website_file(p) or not (ROOT / p).is_file() or (ROOT / p).is_symlink()]
        if unexpected:
            raise ValueError('请单独核对以下文件或删除操作，未发布：' + ', '.join(unexpected))
    if not changed:
        print('没有可提交的数据变化。请用 git status 检查是否还有未推送的提交。')
        return
    git('fetch', 'origin', 'main')
    if git('rev-parse', 'HEAD') != git('rev-parse', 'FETCH_HEAD'):
        raise ValueError('本地与 GitHub 提交不同，请先核对 git status。没有覆盖任何远端文件。')
    print('以下是将要发布的文件：', *changed, sep='\n', flush=True)
    diff_args = ['--stat'] if release else ['--unified=0']
    subprocess.run(['git', '-c', 'core.safecrlf=false', '--no-pager', 'diff', *diff_args, '--', *changed], cwd=ROOT, check=True)
    if input('输入 PUBLISH 确认提交并推送到 GitHub，直接回车取消：').strip() != 'PUBLISH':
        print('已取消，改动仅保留在本地。')
        return
    subprocess.run(['node', 'node_modules/next/dist/bin/next', 'build'], cwd=ROOT, check=True)
    if new:
        git('add', '--', *new)
    title = '更新学术主页和研究成果' if release else '同步 Google Scholar 与专利数据'
    if not release and set(changed).intersection(SERVICE_FILES.values()):
        title = '更新学术服务' if set(changed) <= set(SERVICE_FILES.values()) else '更新学术服务与研究成果数据'
    git('commit', '--only', '-m', title, '--', *changed)
    try:
        git('push', 'origin', 'main')
    except subprocess.CalledProcessError as error:
        raise ValueError('本地提交已完成，推送未确认。请检查网络和 git status 后执行 git push origin main。') from error
    print('已推送。可到 GitHub Actions 查看部署进度。')


def menu():
    print('学术主页维护工具\n1  更新论文引用、学术指标和专利（默认，仅本地）'
          '\n2  只更新论文引用和学术指标\n3  只更新专利\n4  预览变化，不改网站'
          '\n5  检查并发布同步数据和学术服务到 GitHub\n6  从已保存的 Scholar 网页更新'
          '\n7  发布整版网站（含页面改版，先核对文件清单）'
          '\n8  新增学术服务（中英文同步）\n0  退出')
    choice = input('请选择：').strip() or '1'
    if choice == '0':
        return
    if choice == '8':
        add_service()
        return
    if choice in ('5', '7'):
        publish_data(release=choice == '7')
        return
    if choice == '6':
        path = input('将保存的 HTML 文件拖到这里，按回车：').strip().strip('"')
        day = input('网页保存日期（YYYY-MM-DD）：').strip()
        main(['--scholar-only', '--input', path, '--date', day, '--apply'])
    else:
        options = {'1': ['--apply'], '2': ['--scholar-only', '--apply'],
                   '3': ['--patents-only', '--apply'], '4': []}
        if choice not in options:
            raise ValueError('请使用菜单中的数字。')
        main(options[choice] + proxy_options())
    print('核对报告在 tmp 文件夹。新论文候选只列在报告中，未自动加入。')
    if choice != '4':
        print('本地数据已处理，尚未发布。如需上线，请再次运行并选择 5。')


if __name__ == '__main__':
    try:
        if sys.argv[1:] == ['--menu']:
            menu()
        else:
            main()
    except (ValueError, OSError, subprocess.CalledProcessError, EOFError) as error:
        raise SystemExit(str(error))
