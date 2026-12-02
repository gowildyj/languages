import { AudioLines, BookOpenText, ChevronRight, Globe2, Headphones } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Catalog } from '../../types/content.ts'
import type { Recent } from '../../core/storage/preferences.ts'

export function Home({ catalog, recent, listening }: { catalog: Catalog; recent?: Recent; listening?: Recent }) {
  const last = catalog.languages.find((language) => language.locale === recent?.locale)
  const lastAudio = catalog.languages.find((language) => language.locale === listening?.locale)
  return <>
    <header className="topline"><span><Globe2 size={17} /> 나의 학습 공간</span></header>
    <section className="hero">
      <div className="hero-copy">
        <h1>오늘은 어떤 언어를<br className="desktop-break" /> 배워볼까요?</h1>
        <p>새로운 문자를 만나고, 매일 쓰는 표현을 들어보세요.</p>
        <a className="primary" href="#language-selection" onClick={(event) => {
          event.preventDefault()
          const section = document.getElementById('language-selection')
          section?.focus({ preventScroll: true })
          section?.scrollIntoView({ block: 'start' })
        }}>언어 선택 <ChevronRight size={17} /></a>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
        <AudioLines size={112} strokeWidth={1.05} />
        <span className="floating glyph-one">ก</span><span className="floating glyph-two">Я</span>
        <span className="floating glyph-three">É</span><span className="floating glyph-four">中</span>
      </div>
    </section>
    <section id="language-selection" tabIndex={-1} className="home-section">
      <h2>학습 언어</h2>
      <div className="language-grid">{catalog.languages.map((language) =>
        <Link className="language-card" key={language.locale} to={`/learn/${language.locale}`}>
          <span className={`language-glyph ${language.locale}`} lang={language.locale}>{language.mark}</span>
          <span className="language-card-copy"><strong>{language.name}</strong><span lang={language.locale}>{language.nativeName}</span></span>
          <ChevronRight className="language-chevron" size={18} />
          <span className="language-description">{language.description}</span>
        </Link>)}</div>
    </section>
    <section className="home-section recent-section">
      <h2>이어서 학습</h2>
      <div className="recent-grid">
        <Link to={last && recent ? `/learn/${last.locale}/${recent.lesson}` : `/learn/${catalog.languages[0].locale}`} className="recent-card">
          <span className="recent-icon"><BookOpenText size={22} /></span>
          <span><strong>최근 학습</strong><small>{last ? `${last.name} 학습 이어가기` : '첫 학습 단원 열기'}</small></span>
          <ChevronRight size={18} />
        </Link>
        <Link to={lastAudio && listening ? `/listen?locale=${lastAudio.locale}&module=${listening.lesson}` : '/listen'} className="recent-card">
          <span className="recent-icon lilac"><Headphones size={22} /></span>
          <span><strong>최근 듣기</strong><small>{lastAudio ? `${lastAudio.name} 다시 듣기` : '집중 듣기로 가기'}</small></span>
          <ChevronRight size={18} />
        </Link>
      </div>
    </section>
  </>
}
