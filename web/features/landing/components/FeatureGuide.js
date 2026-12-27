import { useEffect, useRef, useState } from 'react';
import { APP_GUIDE, GUIDE_GROUPS } from '@toopeak/shared/appGuide/index.js';
import { Modal } from '@/shared/ui/organisms/Modal';
import { FeatureClip } from '../previews/FeatureClip';
import { wantsLessMotion } from '../state/chickEvents';
import { FeatureDetail } from './FeatureDetail';
import { RevealTitle } from './RevealTitle';

const FEATURE_HASH = /^#feature-(.+)/;
const VISIBLE_SHARE = 0.25;

/** Page tint and the chick's line, per group. */
const GROUP_LOOK = {
  study: { mood: 'lilac', say: 'Choose a card and I’ll show you how it works.' },
  practice: { mood: 'mint', say: 'Train your ears here, then take a timed test.' },
  account: { mood: 'lemon', say: 'Study as a guest, or sign in to keep it on every device.' },
};

/**
 * Every feature. Pressing one opens how to use it, its limits and its questions. All the words
 * come from packages/shared/appGuide.
 * @param {{hasClips?: boolean}} props - Whether each one shows its moving preview; a page of plain lists has none.
 * @returns {JSX.Element} The section.
 */
export function FeatureGuide({ hasClips = true }) {
  const section = useRef(null);
  const visible = useVisibleFeatures(section);
  const [openId, setOpenId] = useOpenFeature();
  const chosen = APP_GUIDE.find((feature) => feature.id === openId);

  useEffect(() => {
    if (!chosen) return undefined;
    const page = section.current.closest('.lp');
    const previous = document.activeElement;
    page.inert = true;
    document.querySelector('.modal:has(.lp-detail) .modal-head button')?.focus({ preventScroll: true });
    return () => {
      page.inert = false;
      previous?.focus({ preventScroll: true });
    };
  }, [chosen]);

  return (
    <section id="features" className="lp-features" ref={section}>
      <div className="lp-features-head">
        <div>
          <RevealTitle>Everything you can do here</RevealTitle>
          <p className="visually-hidden">Choose a feature to see how to use it and what it cannot do.</p>
        </div>
      </div>
      {GUIDE_GROUPS.map((group) => {
        const features = APP_GUIDE.filter((feature) => feature.group === group.id);
        return (
          <div key={group.id} className="lp-group">
            <h3>{group.label}</h3>
            <div
              className="lp-feature-grid"
              data-say={GROUP_LOOK[group.id].say}
              data-perch=""
              data-mood={GROUP_LOOK[group.id].mood}
              data-reveal="deal"
            >
              {features.map((feature, index) => (
                <div key={feature.id} className="lp-feature" style={{ '--i': index }} data-id={feature.id}>
                  {hasClips && <FeatureClip id={feature.id} playing={!chosen && visible.has(feature.id)} />}
                  <button
                    type="button"
                    className="lp-feature-text"
                    aria-expanded={openId === feature.id}
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(feature.id)}
                  >
                    <b>{feature.name}</b>
                    <span>{feature.summary}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <Modal open={!!chosen} title={chosen?.name} onClose={() => setOpenId(null)}>
        {chosen && <FeatureDetail key={chosen.id} feature={chosen} />}
      </Modal>
    </section>
  );
}

/**
 * Which previews are on screen: those play, over and over; the others rest. "Reduce motion" plays none.
 * @param {{current: HTMLElement}} section - Ref around the feature cards.
 * @returns {Set<string>} Feature ids.
 */
function useVisibleFeatures(section) {
  const [visible, setVisible] = useState(() => new Set());
  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    const watcher = new IntersectionObserver(
      (entries) =>
        setVisible((before) => {
          const now = new Set(before);
          entries.forEach(({ target, isIntersecting }) => now[isIntersecting ? 'add' : 'delete'](target.dataset.id));
          return now;
        }),
      { threshold: VISIBLE_SHARE },
    );
    section.current.querySelectorAll('[data-id]').forEach((node) => watcher.observe(node));
    return () => watcher.disconnect();
  }, [section]);
  return visible;
}

/**
 * The open feature. A link to #feature-<id> anywhere on the page opens it too.
 * @returns {[string|null, (id: string|null) => void]} Its id and how to change it.
 */
function useOpenFeature() {
  const [openId, setOpenId] = useState(null);
  useEffect(() => {
    /**
     * Opens the feature named in the address.
     * @returns {void}
     */
    function followHash() {
      const id = window.location.hash.match(FEATURE_HASH)?.[1];
      setOpenId(APP_GUIDE.some((feature) => feature.id === id) ? id : null);
    }
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);
  return [
    openId,
    (id) => {
      if (FEATURE_HASH.test(window.location.hash)) {
        history.replaceState(history.state, '', location.pathname + location.search);
      }
      setOpenId(id);
    },
  ];
}
