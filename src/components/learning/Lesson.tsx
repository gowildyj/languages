import { Bookmark, ChevronLeft, ChevronRight, Headphones, RotateCw, Search } from 'lucide-react'
import { useState } from 'react'
import { AudioButton, SettingsPanel } from './AudioControls.tsx'
import { audio } from '../../core/audio/browser.ts'
import { asset } from '../../core/content/load.ts'
import type { Collection, LessonItem, Module } from '../../types/content.ts'
import type { Settings, Track } from '../../core/audio/engine.ts'

export type LessonProps = {
  settings: Settings
  changeSettings: (settings: Settings) => void
  trackFor: (item: LessonItem) => Track
  favorites: string[]
  toggleFavorite: (id: string) => void
  marks: Record<string, string>
  markItem: (id: string, state: string) => void
}

export function Lesson({ collection, module, settings, changeSettings, trackFor, favorites, toggleFavorite, marks, markItem, focused = false }: LessonProps & {
  collection: Collection; module?: Module; focused?: boolean
}) {
  const [search, setSearch] = useState('')
  const [showOriginal, setShowOriginal] = useState(true)
  const [showTranslation, setShowTranslation] = useState(true)
  const [cards, setCards] = useState(module === 'vocabulary' && !focused)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const query = search.trim().toLocaleLowerCase()
  const items = collection.items.filter((item) =>
    [item.text, item.translation, item.pronunciation, ...(item.tags ?? [])].some((value) => value?.toLocaleLowerCase().includes(query)))
  const item = items[index]
  const original = (item: LessonItem) => <button className="original" lang={item.locale}
    onClick={() => audio.playItem(trackFor(item), settings)}>{showOriginal ? item.text : <span lang="ko">원문 듣기</span>}</button>
  const favorite = (item: LessonItem) => <button className={`icon-button bookmark ${favorites.includes(item.id) ? 'active' : ''}`}
    aria-label={`${item.text} 즐겨찾기`} aria-pressed={favorites.includes(item.id)} onClick={() => toggleFavorite(item.id)}><Bookmark size={19} /></button>
  const confidence = (item: LessonItem) => <label className="confidence">학습 상태
    <select value={marks[item.id] ?? 'new'} onChange={(event) => markItem(item.id, event.target.value)}>
      <option value="new">미학습</option><option value="review">복습</option><option value="known">암기</option>
    </select>
  </label>
  const move = (next: number) => { setIndex(next); setFlipped(false) }

  return <section className="lesson-workspace">
    <header className="lesson-heading"><div>
      <h2>{collection.title}</h2>
      {collection.intro && <p>{collection.intro}</p>}
    </div><button className="primary" disabled={!items.length} onClick={() => {
      audio.playQueue(items.map(trackFor), settings)
    }}><Headphones size={18} /> 전체 듣기</button></header>
    <div className="lesson-actions">
      <label className="search"><Search size={17} /><input type="search" aria-label="학습 항목 검색" value={search}
        placeholder="단어, 뜻, 주제 검색" onChange={(event) => { setSearch(event.target.value); move(0) }} /></label>
      <div className="visibility">
        <button className="pill" aria-pressed={showOriginal} onClick={() => setShowOriginal(!showOriginal)}>원문</button>
        <button className="pill" aria-pressed={showTranslation} onClick={() => setShowTranslation(!showTranslation)}>뜻</button>
        {module === 'vocabulary' && <button className="pill" aria-pressed={cards} onClick={() => { setCards(!cards); move(0) }}>이미지 카드</button>}
      </div>
    </div>
    <SettingsPanel settings={settings} onChange={changeSettings} />
    {!items.length ? <p className="empty">표시할 항목이 없습니다.</p> : cards && item ? <div className="flashcard">
      {item.image && <img loading="lazy" src={asset(item.image.path)} alt={showTranslation ? item.image.alt : ''} />}
      <div className="flash-body">
        <div className="flash-controls">
          <AudioButton track={trackFor(item)} settings={settings} />{favorite(item)}
        </div>
        <div className="card-answer">{flipped
          ? <strong>{showTranslation ? item.translation : '뜻이 숨겨져 있습니다.'}</strong> : original(item)}</div>
        <button className="pill flip" onClick={() => setFlipped(!flipped)}><RotateCw size={16} /> {flipped ? '원문 보기' : '뜻 보기'}</button>
        {confidence(item)}
        <div className="flash-pagination">
          <button className="icon-button" aria-label="이전 카드" disabled={index === 0} onClick={() => move(index - 1)}><ChevronLeft size={20} /></button>
          <span>{index + 1} / {items.length}</span>
          <button className="icon-button" aria-label="다음 카드" disabled={index === items.length - 1} onClick={() => move(index + 1)}><ChevronRight size={20} /></button>
        </div>
      </div>
    </div> : <ul className={module === 'alphabet' ? 'item-list alphabet-grid' : 'item-list'}>
      {items.map((entry) => <li className="learning-item" key={entry.id} dir="auto">
        <div className="item-copy">
          {entry.speaker && <small dir="ltr">{entry.speaker}</small>}
          {original(entry)}
          {showOriginal && entry.pronunciation && <span className="pronunciation">{entry.pronunciation}</span>}
          {showTranslation && <span lang="ko">{entry.translation}</span>}
          {showTranslation && entry.note && <small lang="ko">{entry.note}</small>}
        </div>
        <div className="item-tools"><AudioButton track={trackFor(entry)} settings={settings} />{favorite(entry)}</div>
      </li>)}
    </ul>}
  </section>
}
