import re, glob, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob('*.toml')):
    src = open(f, encoding='utf8').read()
    m = re.search(r'^web\.notice_text\s*=\s*"(.*)"\s*$', src, re.M)
    if not m:
        print(f, 'MISSING')
        continue
    raw = m.group(1)
    v = raw.replace('\\n', '\n').replace('\\"', '"').replace('\\\\', '\\')
    paras = v.split('\n\n')
    ok = (v.startswith('**') and v.count('**') == 2 and len(paras) == 3
          and 'WebAssembly' in paras[1])
    print(f, 'OK' if ok else 'FAIL',
          'paras=%d marks=%d wasm=%s' % (
              len(paras), v.count('**'),
              'WebAssembly' in paras[1] if len(paras) > 1 else '-'))
