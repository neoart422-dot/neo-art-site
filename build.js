// 네오아트플래닝 홈페이지 빌드 스크립트 (외부 패키지 없이 Node만으로 동작)
// 사용법: node build.js            → _site/ 에 실제 사이트 생성
//         PREVIEW=1 node build.js  → 미리보기용(모든 링크를 index.html 로 끝나게) 생성
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, process.env.OUT || '_site');
const PREVIEW = !!process.env.PREVIEW;

const read = (f) => JSON.parse(fs.readFileSync(path.join(SRC, 'content', f), 'utf8'));
const site = read('site.json');
const stores = read('stores.json').items || [];
const ex = read('exhibitions.json');
const business = read('business.json').items || [];
const frames = read('frames.json');
const faq = read('faq.json');
const guides = read('guides.json').items || [];
const SITE_URL = 'https://www.neo-art.kr';
const news = (read('news.json').items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const paras = (s) => String(s ?? '').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
const fmtDate = (d) => { const m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[1]}.${m[2]}.${m[3]}` : esc(d); };
const tel = (n) => String(n || '').replace(/[^0-9+]/g, '');
const ext = (u) => /^https?:\/\//.test(u || '');

function makeRel(depth) {
  const up = '../'.repeat(depth);
  return function rel(p) {
    if (!p) return '';
    if (ext(p) || p.startsWith('mailto:') || p.startsWith('tel:') || p.startsWith('#')) return p;
    let hash = '';
    const hi = p.indexOf('#'); if (hi > 0) { hash = p.slice(hi); p = p.slice(0, hi); }
    let clean = p.replace(/^\/+/, '');
    if (clean === '' || clean.endsWith('/')) clean += PREVIEW ? 'index.html' : '';
    return ((up + clean) || './') + hash;
  };
}

const NAV = [
  ['/', '홈'],
  ['/about/', '회사소개'],
  ['/stores/', '직영매장 안내'],
  ['/frames/', '명화 액자'],
  ['/business/', '사업분야'],
  ['/exhibitions/', '전시기획'],
  ['/news/', '소식'],
  ['/faq/', '자주 묻는 질문'],
  ['/contact/', '문의'],
];

function layout({ url, title, description, body, depth, image, jsonld }) {
  const rel = makeRel(depth);
  const nav = NAV.map(([href, label]) => `<a href="${rel(href)}"${href === url ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const fullTitle = url === '/' ? `${site.company} | 세계명화 액자 · 레플리카 명화 · 명화 기획전 · 아트상품` : `${title} | ${site.company}`;
  const canonical = SITE_URL + url;
  const ogImage = SITE_URL + (image || site.hero_image);
  const head = `<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.lead)}">
<meta name="naver-site-verification" content="abe42e767feab6687d1461666da594cc9c7a04ee">
<meta name="google-site-verification" content="ZS1GhV__BB5UeOcxYguM43L-nrqh3kaWzt0FJjzODnI">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || site.lead)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:site_name" content="${esc(site.company)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${canonical}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
<meta name="naver-site-verification" content="5f386104910a3afb9ee32b36ac5e4bb6237f8d69">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nanum+Myeongjo:wght@400;700;800&family=IBM+Plex+Sans+KR:wght@400;500;600&display=swap">
<link rel="stylesheet" href="${rel('/assets/css/site.css')}">`;
  const page = `
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="masthead">
  <div class="wrap masthead__row">
    <a class="brand" href="${rel('/')}"><span class="brand__mark">NEO·ART</span><span class="brand__name">${esc(site.company)}</span></a>
    <details class="menu">
      <summary aria-label="메뉴 열기"><span></span><span></span><span></span></summary>
      <nav class="menu__panel" aria-label="주 메뉴">${nav}<a class="menu__shop" href="${esc(site.smartstore)}" target="_blank" rel="noopener">온라인 아트샵 ↗</a></nav>
    </details>
    <nav class="topnav" aria-label="주 메뉴">${nav}</nav>
    <a class="shopbtn" href="${esc(site.smartstore)}" target="_blank" rel="noopener">온라인 아트샵 ↗</a>
  </div>
</header>
<main id="main">${body(rel)}</main>
<footer class="footer">
  <div class="wrap footer__grid">
    <div>
      <p class="footer__brand">${esc(site.company)}</p>
      <p>${esc(site.company_en)}</p>
      <p class="footer__links">
        <a href="${esc(site.smartstore)}" target="_blank" rel="noopener">스마트스토어</a>
        <a href="${esc(site.blog)}" target="_blank" rel="noopener">블로그</a>
        <a href="${esc(site.instagram)}" target="_blank" rel="noopener">인스타그램</a>
        <a href="${rel('/faq/')}">자주 묻는 질문</a>
        ${guides.map((g) => `<a href="${rel(`/guide/${g.slug}/`)}">${esc(g.eyebrow)}</a>`).join('\n        ')}
      </p>
    </div>
    <dl class="footer__info">
      <div><dt>대표</dt><dd>${esc(site.ceo)}</dd></div>
      <div><dt>사업자등록번호</dt><dd>${esc(site.biz_no)}</dd></div>
      <div><dt>본사</dt><dd>${esc(site.hq_address)}</dd></div>
      <div><dt>사업장</dt><dd>${esc(site.biz_address)}</dd></div>
      <div><dt>전화</dt><dd>${esc(site.phone)} · ${esc(site.mobile)}</dd></div>
      <div><dt>이메일</dt><dd>${esc(site.email)}</dd></div>
    </dl>
  </div>
  <div class="wrap footer__legal">© ${new Date().getFullYear()} ${esc(site.company_en)}</div>
</footer>
<script>(function(){var imgs=[].slice.call(document.querySelectorAll('.gallery img'));if(!imgs.length)return;var box=document.createElement('div');box.className='lightbox';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.innerHTML='<button class="lightbox__close" aria-label="닫기">&times;</button><button class="lightbox__nav lightbox__prev" aria-label="이전 사진">&#8249;</button><figure><img alt=""><figcaption></figcaption></figure><button class="lightbox__nav lightbox__next" aria-label="다음 사진">&#8250;</button>';document.body.appendChild(box);var bi=box.querySelector('img'),bc=box.querySelector('figcaption'),cur=0,last=null;function show(i){cur=(i+imgs.length)%imgs.length;var im=imgs[cur];bi.src=im.currentSrc||im.src;bi.alt=im.alt;bc.textContent=im.alt;}function open(i){last=document.activeElement;show(i);box.hidden=false;document.documentElement.style.overflow='hidden';box.querySelector('.lightbox__close').focus();}function close(){box.hidden=true;document.documentElement.style.overflow='';if(last)last.focus();}imgs.forEach(function(im,i){im.tabIndex=0;im.style.cursor='zoom-in';im.setAttribute('role','button');im.addEventListener('click',function(){open(i);});im.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i);}});});box.addEventListener('click',function(e){var t=e.target;if(t.closest('.lightbox__prev'))show(cur-1);else if(t.closest('.lightbox__next'))show(cur+1);else if(t===bi)return;else close();});document.addEventListener('keydown',function(e){if(box.hidden)return;if(e.key==='Escape')close();else if(e.key==='ArrowLeft')show(cur-1);else if(e.key==='ArrowRight')show(cur+1);});var sx=null;box.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});box.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)show(cur+(dx<0?1:-1));sx=null;});})();</script>
${PREVIEW ? `<script>document.addEventListener('submit',function(e){e.preventDefault();var n=document.getElementById('form-note');if(n){n.hidden=false;}});</script>` : ''}`;
  const isRootPreview = PREVIEW && depth === 0;
  if (isRootPreview) return head + '\n' + page; // 미리보기 첫 화면은 조각 형태로 게시
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${head}
</head>
<body>${page}
</body>
</html>`;
}

const figure = (rel, src, cap, cls = '') => src ? `<figure class="plate ${cls}"><img src="${rel(src)}" alt="${esc(cap || '')}" loading="lazy">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>` : '';

const sectionHead = (eyebrow, title, lead) => `<header class="sechead"><p class="eyebrow">${esc(eyebrow)}</p><h2>${esc(title).split(/,\s*/).map((t, i, a) => `<span class="nb">${t}${i < a.length - 1 ? ',' : ''}</span>`).join(' ')}</h2>${lead ? `<p class="sechead__lead">${esc(lead)}</p>` : ''}</header>`;

const contactBlock = (rel, compact) => `
<section class="contact ${compact ? 'contact--compact' : ''}" id="contact">
  <div class="wrap contact__grid">
    <div class="contact__info">
      <p class="eyebrow">문의</p>
      <h2><span class="nb">전시 유치,</span> <span class="nb">명화 구입,</span> <span class="nb">공간 설치</span></h2>
      <p>궁금하신 내용을 남겨 주시면 담당자가 확인한 뒤 자세히 안내해 드립니다.</p>
      <dl class="contact__dl">
        <div><dt>대표전화</dt><dd><a href="tel:${tel(site.phone)}">${esc(site.phone)}</a></dd></div>
        <div><dt>휴대전화</dt><dd><a href="tel:${tel(site.mobile)}">${esc(site.mobile)}</a></dd></div>
        <div><dt>이메일</dt><dd><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></dd></div>
      </dl>
    </div>
    <form class="form" action="https://formsubmit.co/${esc(site.form_email)}" method="POST">
      <input type="hidden" name="_subject" value="[홈페이지 문의] 네오아트플래닝">
      <input type="hidden" name="_template" value="table">
      <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off">
      <div class="form__row">
        <label for="f-name">이름 또는 기관명</label>
        <input id="f-name" name="이름" required>
      </div>
      <div class="form__row">
        <label for="f-phone">연락처</label>
        <input id="f-phone" name="연락처" type="tel" required>
      </div>
      <div class="form__row">
        <label for="f-topic">문의 종류</label>
        <select id="f-topic" name="문의종류">
          <option>전시 유치</option><option>전시용 작품 공급</option><option>명화 구입</option><option>공간 맞춤 명화 설치</option><option>아트상품 공급·입점</option><option>기타</option>
        </select>
      </div>
      <div class="form__row">
        <label for="f-msg">내용</label>
        <textarea id="f-msg" name="내용" rows="5" required></textarea>
      </div>
      <button type="submit" class="btn btn--solid">문의 보내기</button>
      <script>(function(){var m={'#topic-exhibit':'전시 유치','#topic-artwork':'전시용 작품 공급','#topic-buy':'명화 구입','#topic-supply':'아트상품 공급·입점'};var v=m[location.hash];if(v){var s=document.getElementById('f-topic');if(s)s.value=v;}})();</script>
      <p class="form__note" id="form-note" hidden>미리보기에서는 문의가 전송되지 않습니다. 실제 홈페이지에서는 이메일로 전달됩니다.</p>
    </form>
  </div>
</section>`;


// ---------- 검색엔진용 구조화 데이터 ----------
function orgLd(withStores) {
  const org = {
    '@type': 'Organization', '@id': SITE_URL + '/#org', name: site.company, alternateName: ['네오아트', 'NEO-ART', site.company_en],
    url: SITE_URL + '/', telephone: site.phone, email: site.email, logo: SITE_URL + site.hero_image,
    address: { '@type': 'PostalAddress', streetAddress: site.hq_address, addressCountry: 'KR' },
    sameAs: [site.smartstore, site.blog, site.instagram].filter(Boolean),
    subjectOf: (site.press || []).map((a) => ({ '@type': 'NewsArticle', headline: a.title, url: a.url, datePublished: a.date, publisher: { '@type': 'Organization', name: a.outlet } })),
  };
  const graph = [org, { '@type': 'WebSite', '@id': SITE_URL + '/#site', url: SITE_URL + '/', name: site.company, inLanguage: 'ko-KR', publisher: { '@id': SITE_URL + '/#org' } }];
  if (withStores) stores.forEach((s) => graph.push({
    '@type': /갤러리/.test(s.name) ? 'ArtGallery' : 'Store', name: `${s.name} (${site.company})`, description: s.description,
    address: { '@type': 'PostalAddress', streetAddress: s.address || s.location, addressCountry: 'KR' },
    image: (s.images || []).slice(0, 1).map((i) => SITE_URL + i), parentOrganization: { '@id': SITE_URL + '/#org' },
    ...(s.hours ? { openingHours: s.hours } : {}),
  }));
  return { '@context': 'https://schema.org', '@graph': graph };
}

// ---------- pages ----------
const pages = [];

pages.push({ url: '/', title: '홈', description: '모네·고흐·클림트·르누아르 세계명화 액자와 레플리카 명화 전문 ㈜네오아트플래닝. 원본 데이터 출력에 6~8회 리터칭으로 완성한 원작 같은 명화, 문화재단·문화예술회관 세계명화 기획전, 명화 아트상품 제작·납품. 킨텍스·시흥·김해공항·해운대 직영매장.', jsonld: orgLd(true), body: (rel) => `
<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__text">
      <p class="eyebrow">${esc(site.hero_eyebrow || '')}</p>
      <h1>${esc(site.headline).split(/,\s*/).map((t, i, a) => `<span class="nb">${t}${i < a.length - 1 ? ',' : ''}</span>`).join(' ')}</h1>
      <p class="hero__en">${esc(site.headline_en)}</p>
      <p class="hero__lead">${esc(site.lead)}</p>
      <div class="hero__cta">
        <a class="btn btn--solid" href="#for-you">찾으시는 서비스 보기 ↓</a>
        <a class="btn" href="${rel('/contact/')}">바로 문의하기</a>
      </div>
    </div>
    ${(site.hero_images || []).length ? `<div class="hero__duo">${site.hero_images.map((h) => `<figure class="hero__shot">
      <img src="${rel(h.image)}" alt="${esc(h.caption)}"${h.position ? ` style="object-position:${esc(h.position)}"` : ''}>
      <figcaption>${esc(h.caption)}</figcaption>
    </figure>`).join('')}</div>` : `<figure class="hero__art">
      <img src="${rel(site.hero_image)}" alt="${esc(site.hero_caption_artist)} 〈${esc(site.hero_caption_title)}〉 레플리카">
      <figcaption>${esc(site.hero_caption_artist)} 〈${esc(site.hero_caption_title)}〉, ${esc(site.hero_caption_note)}</figcaption>
    </figure>`}
  </div>
</section>

<section class="section audiences" id="for-you">
  <div class="wrap">
    ${sectionHead('고객별 안내', '찾으시는 서비스를 안내해 드립니다', '')}
    <div class="audgrid${(site.audiences || []).length === 4 ? ' audgrid--4' : ''}">
      ${(site.audiences || []).map((a) => `<article class="aud">
        <img src="${rel(a.image)}" alt="${esc(a.title)}" loading="lazy"${a.fit === 'contain' ? ' class="aud__img--whole"' : ''}${a.position ? ` style="object-position:${esc(a.position)}"` : ''}>
        <div class="aud__body">
          <p class="aud__who">${esc(a.who)}</p>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.text)}</p>
          <div class="aud__cta">
            ${a.cta ? `<a class="btn btn--solid" href="${rel(a.link)}"${ext(a.link) ? ' target="_blank" rel="noopener"' : ''}>${esc(a.cta)}${ext(a.link) ? ' ↗' : ''}</a>` : ''}
            ${a.cta2 ? `<a class="btn" href="${rel(a.link2)}">${esc(a.cta2)}</a>` : ''}
          </div>
        </div>
      </article>`).join('')}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    ${sectionHead('Painting Ovelab', '단순 출력물이 아닌, 수차례 붓질로 완성되는 프리미엄 레플리카입니다', '원본 데이터로 출력한 캔버스 위에 6~8회 리터칭을 더해 붓자국과 물감의 두께, 세월이 만든 갈라짐까지 원작처럼 되살립니다.')}
    <ol class="steps">
      <li><img src="${rel('/assets/img/process-1.jpg')}" alt="캔버스 고해상도 프린팅" loading="lazy"><h3>원본 데이터 · 캔버스 프린팅</h3><p>해외 미술관에서 정식으로 구입한 원본 데이터를 정밀하게 색보정한 뒤, 캔버스에 고해상도로 출력합니다.</p></li>
      <li><img src="${rel('/assets/img/process-2.jpg')}" alt="리터칭 작업" loading="lazy"><h3>Painting Ovelab 리터칭</h3><p>붓으로 물감을 여러 겹 올려 손으로 그린 듯한 입체감과 색의 깊이를 되살립니다.</p></li>
      <li><img src="${rel('/assets/img/process-3.jpg')}" alt="원목액자 마감" loading="lazy"><h3>작품별 원목액자</h3><p>15년 경력의 액자 전문가가 작품에 가장 잘 어울리는 원목액자를 골라 마무리합니다.</p></li>
    </ol>
    <p class="more"><a href="${rel('/about/')}#replica">레플리카 명화 자세히 보기 →</a></p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    ${sectionHead('직영 매장', '명화 액자와 아트상품, 이제 매장에서 직접 만나 보세요', '')}
    <div class="storestrip">
      ${stores.map((s) => `<a class="storecard" href="${rel('/stores/')}#store-${stores.indexOf(s) + 1}">
        <img src="${rel((s.images || [])[0])}" alt="${esc(s.name)}" loading="lazy">
        <span class="storecard__region">${esc(s.region)}</span>
        <strong>${esc(s.name)}</strong>
        <span class="storecard__loc">${esc(s.location)}</span>
      </a>`).join('')}
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    ${sectionHead('전시기획', '세계명화 기획전시', ex.intro)}
    <div class="exgrid">
      ${(ex.packages || []).slice(0, 4).map((p) => `<article class="excard">
        <img src="${rel(p.image)}" alt="${esc(p.title)} 전시 전경" loading="lazy">
        <div><h3>${esc(p.title)}</h3><p class="excard__meta">작품 ${esc(p.works)}</p><p class="excard__meta">${esc(p.sections)}</p></div>
      </article>`).join('')}
    </div>
    <p class="more"><a href="${rel('/exhibitions/')}">전시 패키지와 진행 이력 보기 →</a></p>
  </div>
</section>

<section class="section">
  <div class="wrap shopband">
    <div class="shopband__img">${figure(rel, '/assets/img/goods-5.jpg', '명화 3단 우산')}</div>
    <div class="shopband__text">
      <p class="eyebrow">온라인 아트샵</p>
      <h2>명화 액자와 아트굿즈, 온라인으로 편하게 만나 보세요</h2>
      <p>국내 최대 규모의 세계명화 레플리카와 원목액자, 명화 우산·파우치·에코백 등 아트굿즈를 네이버 스마트스토어에서 만나 보실 수 있습니다.</p>
      <a class="btn btn--solid" href="${esc(site.smartstore)}" target="_blank" rel="noopener">스마트스토어 바로가기 ↗</a>
    </div>
  </div>
</section>

${news.length ? `<section class="section section--tint"><div class="wrap">
  ${sectionHead('소식', '네오아트 소식', '')}
  <ul class="newslist">${news.slice(0, 3).map((n, i) => `<li><a href="${rel('/news/')}#news-${i + 1}"><time>${fmtDate(n.date)}</time><span>${esc(n.title)}</span></a></li>`).join('')}</ul>
</div></section>` : ''}

${contactBlock(rel, true)}
` });

pages.push({ url: '/about/', title: '회사소개', description: '㈜네오아트플래닝 대표 인사말, 회사 개요, 레플리카 명화와 Painting Ovelab 기법 소개', body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">회사소개</p><h1>${esc(site.company)}</h1><p>${esc(site.company_en)}</p></div></section>

<section class="section">
  <div class="wrap greeting">
    <div class="greeting__head"><p class="eyebrow">인사말</p><h2>${esc(site.greeting_title)}</h2><p class="hero__en">${esc(site.greeting_en || site.headline_en)}</p></div>
    <div class="greeting__body prose">${paras(site.greeting)}<p class="sign">${esc(site.company)} 대표 <strong>${esc(site.ceo)}</strong></p></div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    ${sectionHead('회사 개요', '한눈에 보는 네오아트플래닝', '')}
    <div class="tablewrap"><table class="facts">
      <tr><th>회사명</th><td>${esc(site.company)} (${esc(site.company_en)})</td></tr>
      <tr><th>대표자</th><td>${esc(site.ceo)}</td></tr>
      <tr><th>본사</th><td>${esc(site.hq_address)}</td></tr>
      <tr><th>운영 브랜드</th><td>갤러리네오 · 카페네오 · 갤러리오라 · 아트샵 오라</td></tr>
      <tr><th>직영 매장</th><td>${stores.map((s) => `${esc(s.name)} <span class="muted">${esc(s.location)}</span>`).join('<br>')}</td></tr>
      <tr><th>사업 분야</th><td>${business.map((b) => esc(b.title)).join(' · ')}</td></tr>
      <tr><th>핵심 기술</th><td>『Painting Ovelab』 (고해상도 캔버스 프린팅과 6~8회 리터칭)</td></tr>
      <tr><th>문의</th><td>${esc(site.phone)} · ${esc(site.mobile)} · ${esc(site.email)}</td></tr>
    </table></div>
  </div>
</section>

${(site.press || []).length ? `<section class="section" id="press">
  <div class="wrap">
    ${sectionHead('언론 보도', '언론에 소개된 네오아트플래닝', '')}
    <ul class="press">${site.press.map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener"><span class="press__meta">${esc(a.outlet)} · ${esc(a.date.replace(/-/g, '.'))}</span><span class="press__title">${esc(a.title)}</span></a></li>`).join('')}</ul>
  </div>
</section>

` : ''}<section class="section" id="replica">
  <div class="wrap">
    ${sectionHead('레플리카 명화란?', '명화를 재현하는 방법은 여러 가지입니다', '')}
    <div class="compare">
      <div><h3>아트포스터</h3><p>종이에 인쇄한 그림입니다. 평면적이어서 붓 터치와 물감의 질감은 느낄 수 없습니다.</p></div>
      <div><h3>모사화</h3><p>화가가 원작을 보며 손으로 따라 그린 그림입니다. 그리는 사람에 따라 원작과 색감·분위기가 크게 달라질 수 있습니다.</p></div>
      <div class="compare__ours"><h3>네오아트 레플리카</h3><p>캔버스에 원본 디지털 데이터를 출력하고 붓으로 직접 리터칭해, 원작의 색감과 질감을 그대로 전합니다.</p></div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap ovelab">
    <div class="ovelab__text">
      <p class="eyebrow">독자 개발 기법</p>
      <h2>Painting Ovelab</h2>
      <div class="prose">
        <p>원작의 색상과 세부 묘사는 디지털 프린팅으로 구현하고, 작품에 생명력을 불어넣는 도톰한 질감과 깊이 있는 화면은 손으로 마무리합니다.</p>
        <p>디지털 출력 후 6~8회에 걸친 리터칭으로 표면을 다듬어, 물감이 손끝에 묻어날 듯한 생생한 질감을 살립니다. 오랜 세월이 남긴 표면의 크랙(갈라짐)까지 섬세하게 표현합니다.</p>
      </div>
    </div>
    <div class="ovelab__imgs">
      ${figure(rel, '/assets/img/ovelab-1.jpg', '클로드 모네 〈푸르빌 절벽 위의 산책〉 레플리카')}
      ${figure(rel, '/assets/img/ovelab-3.jpg', '리터칭으로 살린 붓자국 질감')}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    ${sectionHead('액자 재현', '액자까지 원작 그대로', '밀레 〈이삭줍기〉는 오르세 미술관에 걸린 원작의 액자까지 그대로 재현했습니다.')}
    <div class="pair">
      ${figure(rel, '/assets/img/frame-original.jpg', '오르세 미술관에 전시된 원작과 액자')}
      ${figure(rel, '/assets/img/frame-replica.jpg', '네오아트가 재현한 작품과 액자')}
    </div>
  </div>
</section>
` });

pages.push({ url: '/business/', title: '사업분야', description: '세계명화 레플리카 제작·유통, 명화 아트굿즈·K굿즈, 아르떼뮤지엄 등 아트상품 납품, 전시기획사 전시용 레플리카 명화 공급, 세계명화 기획전, 원목액자 수입 유통.', body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">사업분야</p><h1>세계명화의 모든 것을 한곳에서</h1><p>제작과 유통부터 매장 운영, 전시기획까지 네오아트가 직접 맡습니다.</p></div></section>
<section class="section"><div class="wrap bizlist">
  ${business.map((b, i) => `<article class="biz" id="biz-${i + 1}">
    <div class="biz__text"><p class="biz__no">${String(i + 1).padStart(2, '0')}</p><h2>${esc(b.title)}</h2><p>${esc(b.summary)}</p></div>
    <div class="biz__imgs">${(b.images || []).filter(Boolean).map((src) => `<img src="${rel(src)}" alt="${esc(b.title)}" loading="lazy">`).join('')}</div>
  </article>`).join('')}
</div></section>
` });

pages.push({ url: '/exhibitions/', title: '세계명화 기획전', description: '문화재단·문화예술회관을 위한 세계명화 기획전·레플리카전. 고흐전, 모네전, 클림트전, 모네 & 르누아르전, 색깔여행전, 이중섭전 패키지와 2020년부터의 전시 진행 이력. 어린이·가족 명화 체험전, 방학 특별전시까지 작품 대여·운송·설치·도슨트·체험을 한 번에.', body: (rel) => `
<section class="pagehead pagehead--joined"><div class="wrap"><p class="eyebrow">전시기획</p><h1>세계명화 기획전</h1><p>${esc(ex.intro)}</p></div></section>

<section class="section section--flush"><div class="wrap">
  <div class="pkglist">
    ${(ex.packages || []).map((p) => `<article class="pkg">
      <img src="${rel(p.image)}" alt="${esc(p.title)} 전시 전경" loading="lazy">
      <div class="pkg__body"><h3>${esc(p.title)}</h3><p class="pkg__works">작품 ${esc(p.works)}</p><p>${esc(p.sections)}</p></div>
    </article>`).join('')}
  </div>
  <div class="includes"><h3>모든 전시에 함께 준비해 드립니다</h3><ul>${(ex.includes || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
</div></section>

<section class="section section--tint"><div class="wrap">
  ${sectionHead('진행 이력', '2020년부터 함께한 기관', '')}
  <div class="tablewrap"><table class="history">
    <thead><tr><th>연도</th><th>전시</th><th>장소 · 기관</th></tr></thead>
    <tbody>${(ex.history || []).map((h) => `<tr><td class="num">${esc(h.year)}</td><td>${esc(h.title)}</td><td>${esc(h.venue)}</td></tr>`).join('')}</tbody>
  </table></div>
  <div class="gallery">
    ${(ex.history || []).filter((h) => h.image).map((h) => figure(rel, h.image, `${h.venue} · ${h.title} · ${h.year}`)).join('')}
  </div>
</div></section>

<section class="section" id="supply"><div class="wrap">
  ${sectionHead('작품 공급', ex.supply_title || '전시기획사 작품 공급', '전시기획사의 대형 전시에 쓰이는 레플리카 명화를 제작해 공급합니다.')}
  <div class="supply">${(ex.supply || []).map((s) => `<article>${figure(rel, s.image, '')}<h3>${esc(s.title)}</h3><p>${esc(s.detail)}</p></article>`).join('')}</div>
</div></section>
${contactBlock(rel, true)}
` });

pages.push({ url: '/stores/', title: '직영매장 안내', description: '세계명화 액자와 아트상품을 직접 보고 살 수 있는 직영매장. 갤러리네오·카페네오(킨텍스 제2전시장), 갤러리오라(시흥하늘휴게소), 아트샵 오라 킨텍스·김해공항·해운대 엑스더스카이점 위치 안내.', jsonld: orgLd(true), body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">직영매장 안내</p><h1>직영 매장 ${stores.length}곳</h1><p>갤러리네오·카페네오, 갤러리오라, 아트샵 오라는 모두 ㈜네오아트플래닝이 직접 운영하는 매장입니다. 명화 레플리카와 아트굿즈를 가까이에서 보고 고르실 수 있습니다.</p></div></section>
<section class="section"><div class="wrap storelist">
  ${stores.map((s, i) => `<article class="store" id="store-${i + 1}">
    <div class="store__imgs">${(s.images || []).filter(Boolean).map((src, j) => `<img src="${rel(src)}" alt="${esc(s.name)} 매장 사진 ${j + 1}" loading="lazy">`).join('')}</div>
    <div class="store__text">
      <p class="eyebrow">${esc(s.region)} · ${esc(s.type)}</p>
      <h2>${esc(s.name)}</h2>
      <p>${esc(s.description)}</p>
      <dl class="store__dl">
        <div><dt>위치</dt><dd>${esc(s.address || s.location)}</dd></div>
        ${s.hours ? `<div><dt>운영시간</dt><dd>${esc(s.hours)}</dd></div>` : ''}
      </dl>
      ${s.map ? `<a class="btn" href="${esc(s.map)}" target="_blank" rel="noopener">지도 보기 ↗</a>` : ''}
    </div>
  </article>`).join('')}
</div></section>
` });

pages.push({ url: '/news/', title: '소식', description: '네오아트플래닝 매장 오픈, 전시, 신상품 소식', body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">소식</p><h1>네오아트 소식</h1><p>매장 오픈, 전시, 신상품 소식을 전합니다.</p></div></section>
<section class="section"><div class="wrap posts">
  ${news.length ? news.map((n, i) => `<article class="post" id="news-${i + 1}">
    ${n.image ? `<img src="${rel(n.image)}" alt="" loading="lazy">` : ''}
    <div class="post__body"><time>${fmtDate(n.date)}</time><h2>${esc(n.title)}</h2><div class="prose">${paras(n.body)}</div></div>
  </article>`).join('') : '<p>아직 등록된 소식이 없습니다.</p>'}
</div></section>
` });

guides.forEach((g) => pages.push({ url: `/guide/${g.slug}/`, title: g.title, description: g.description,
  jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: g.eyebrow, description: g.description, url: `${SITE_URL}/guide/${g.slug}/`, provider: { '@id': SITE_URL + '/#org' }, areaServed: 'KR' },
  body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">${esc(g.eyebrow)}</p><h1>${esc(g.title)}</h1><p>${esc(g.intro)}</p></div></section>
<section class="section"><div class="wrap"><div class="faq">
  ${(g.sections || []).map((s) => `<section class="faq__group"><h2>${esc(s.h)}</h2><p class="guide__p">${esc(s.p)}</p></section>`).join('')}
  <p class="guide__links">${(g.links || []).map((l, i) => `<a class="btn${i ? '' : ' btn--solid'}" href="${rel(l.href)}">${esc(l.label)}</a>`).join(' ')}</p>
</div></div></section>
` }));

const faqItems = (faq.groups || []).flatMap((g) => g.items || []);
pages.push({ url: '/faq/', title: '자주 묻는 질문', description: '세계명화 기획전 유치, 전시용 레플리카 명화 공급, 명화 액자 구입과 공간 설치, 아트상품 납품에 관해 자주 묻는 질문과 답변.',
  jsonld: { '@context': 'https://schema.org', '@type': 'FAQPage', url: SITE_URL + '/faq/', ...(faq.updated ? { dateModified: faq.updated } : {}), mainEntity: faqItems.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">자주 묻는 질문</p><h1>궁금하신 점을 모았습니다</h1><p>${esc(faq.intro)}</p>${faq.updated ? `<p class="faq__updated">최종 업데이트: ${esc(faq.updated.replace(/^(\d{4})-0?(\d{1,2}).*$/, '$1년 $2월'))}</p>` : ''}</div></section>
<section class="section"><div class="wrap"><div class="faq">
  ${(faq.groups || []).map((g) => `<section class="faq__group"><h2>${esc(g.title)}</h2>${(g.items || []).map((x) => `<div class="faq__item"><h3>${esc(x.q)}</h3><p>${esc(x.a)}</p></div>`).join('')}</section>`).join('')}
  <p class="faq__more">더 궁금하신 점은 <a href="${rel('/contact/')}">문의하기</a>로 남겨 주세요.</p>
</div></div></section>
` });

pages.push({ url: '/contact/', title: '문의', description: '세계명화 기획전 유치, 명화 구입, 공간 맞춤 명화 설치, 아트상품 공급 문의', body: (rel) => `
<section class="pagehead"><div class="wrap"><p class="eyebrow">문의</p><h1>편하게 문의해 주세요</h1><p>전화, 이메일, 아래 문의 양식 가운데 편하신 방법으로 연락 주세요.</p></div></section>
${contactBlock(rel, false)}
` });


pages.push({ url: '/frames/', title: '세계명화 액자 · 모네 · 고흐 · 클림트 그림 액자', description: '모네 그림 액자, 고흐 그림 액자, 클림트·르누아르 명화 액자. 원본 데이터 캔버스 출력에 6~8회 리터칭한 원작 같은 레플리카 명화를 고급 원목액자에 담았습니다. 네이버 스마트스토어 구매, 직영매장 구매, 공간 맞춤 추천·설치.', image: '/assets/img/frames-monet.jpg',
  jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '세계명화 액자', url: SITE_URL + '/frames/', about: (frames.items || []).map((f) => f.keyword), publisher: { '@id': SITE_URL + '/#org' } },
  body: (rel) => `
<section class="pagehead pagehead--joined"><div class="wrap"><p class="eyebrow">레플리카 명화 액자</p><h1>${esc(frames.title)}</h1><p>${esc(frames.intro)}</p></div></section>
<section class="section section--flush"><div class="wrap framelist">
  ${(frames.items || []).map((f, i) => `<article class="frameitem" id="${['monet','gogh','klimt','renoir','etc'][i] || 'item-' + (i + 1)}">
    <figure class="frameitem__img"><img src="${rel(f.image)}" alt="${esc(f.artist)} 레플리카 명화 액자 – ${esc(f.works)}" loading="lazy"></figure>
    <div class="frameitem__text">
      <p class="eyebrow">${esc(f.artist)}</p>
      <h2>${esc(f.keyword)}</h2>
      <p class="frameitem__works">${esc(f.works)}</p>
      <p>${esc(f.text)}</p>
      <div class="aud__cta">
        <a class="btn btn--solid" href="${esc(site.smartstore)}/search?q=${encodeURIComponent(f.search || f.artist)}" target="_blank" rel="noopener">스마트스토어에서 보기 ↗</a>
        <a class="btn" href="${rel('/contact/#topic-buy')}">구입 문의</a>
      </div>
    </div>
  </article>`).join('')}
</div></section>
${(frames.installs || []).length ? `<section class="section"><div class="wrap">
  ${sectionHead('설치 사례', frames.installs_title || '설치 사례', frames.installs_lead || '')}
  <div class="gallery">${frames.installs.map((x) => figure(rel, x.image, x.caption)).join('')}</div>
</div></section>` : ''}
<section class="section section--tint"><div class="wrap">
  ${sectionHead('구입 방법', '편한 방법으로 만나 보세요', '')}
  <div class="compare">${(frames.ways || []).map((w) => `<div><h3>${esc(w.title)}</h3><p>${esc(w.text)}</p><p><a class="btn" href="${rel(w.link)}"${ext(w.link) ? ' target="_blank" rel="noopener"' : ''}>${esc(w.cta)}${ext(w.link) ? ' ↗' : ''}</a></p></div>`).join('')}</div>
</div></section>
${contactBlock(rel, true)}
` });

// ---------- write ----------
fs.rmSync(OUT, { recursive: true, force: true });
for (const p of pages) {
  const depth = p.url === '/' ? 0 : p.url.split('/').filter(Boolean).length;
  const file = path.join(OUT, p.url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, layout({ ...p, depth }));
}
fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });
if (fs.existsSync(path.join(SRC, 'static'))) fs.cpSync(path.join(SRC, 'static'), OUT, { recursive: true });
// 검색엔진용 sitemap.xml / robots.txt
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${SITE_URL}${p.url}</loc><lastmod>${today}</lastmod><priority>${p.url === '/' ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`);
// AI 검색용 회사 소개 (llms.txt)
fs.writeFileSync(path.join(OUT, 'llms.txt'), [
  `# ${site.company} (${site.company_en})`,
  '',
  `> 갤러리네오·카페네오, 갤러리오라, 아트샵 오라를 운영하는 ㈜네오아트플래닝은 세계명화 레플리카 제작·판매, 문화재단·문화예술회관을 위한 세계명화 기획전, 전시기획사 전시용 레플리카 명화 공급, 명화 아트상품 제작·납품을 하는 세계명화 전문기업입니다. 대표 ${site.ceo}.`,
  '',
  '## 주요 페이지',
  `- [세계명화 기획전](${SITE_URL}/exhibitions/): ${ex.intro}`,
  `- [사업분야](${SITE_URL}/business/): ${business.map((b) => b.title).join(', ')}`,
  `- [명화 액자](${SITE_URL}/frames/): ${frames.intro || ''}`,
  `- [직영매장 안내](${SITE_URL}/stores/): ${stores.map((s) => s.name).join(', ')}`,
  ...guides.map((g) => `- [${g.eyebrow}](${SITE_URL}/guide/${g.slug}/): ${g.description}`),
  `- [자주 묻는 질문](${SITE_URL}/faq/): 전시 유치, 작품 공급, 액자 구입·설치, 아트상품 납품 문답`,
  `- [회사소개](${SITE_URL}/about/)`,
  `- [문의](${SITE_URL}/contact/)`,
  '',
  '## 전시 진행 이력',
  ...(ex.history || []).map((h) => `- ${h.year} ${h.title} (${h.venue})`),
  '',
  ...((site.press || []).length ? ['## 언론 보도', ...site.press.map((x) => `- ${x.date} ${x.outlet}: [${x.title}](${x.url})`), ''] : []),
  '## 자주 묻는 질문',
  ...faqItems.flatMap((x) => [`### ${x.q}`, x.a, '']),
  '## 연락처',
  `- 대표전화 ${site.phone || '1588-8540'}`,
  `- 이메일 ${site.email || '2mickey@naver.com'}`,
  `- 온라인 아트샵 ${site.smartstore}`,
  '',
].join('\n'));
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
// 예전 아임웹 주소 → 새 주소로 자동 이동 (검색에 남아 있는 옛 링크 보호)
const OLD = { 'index-real': '/', portfolio: '/exhibitions/', 'GalleryAura-real': '/stores/', frameshop: '/frames/', mediaart: '/business/' };
for (const [from, to] of Object.entries(OLD)) {
  const dir = path.join(OUT, from); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(site.company)}</title><link rel="canonical" href="${SITE_URL}${to}"><meta http-equiv="refresh" content="0; url=${to}"><meta name="robots" content="noindex"></head><body><a href="${to}">${SITE_URL}${to}</a><script>location.replace(${JSON.stringify(to)})</script></body></html>`);
}
console.log(`built ${pages.length} pages → ${OUT}${PREVIEW ? ' (preview)' : ''}`);
