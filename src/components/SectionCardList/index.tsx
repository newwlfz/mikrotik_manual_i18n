import React from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import styles from './styles.module.css';

export type SectionCardListItem = {
  /** Card heading. */
  title: string;
  /** One-line summary; omitted for a card that only carries a title. */
  description?: string;
  /** In-site link target, already relative to the current page. */
  href: string;
  /** Emoji or short glyph shown before the title. */
  icon?: string;
};

type Props = {
  items: SectionCardListItem[];
};

/**
 * Grid of links, laid out like the card list on the official manual's landing
 * pages: two cards per row, each with an icon, a heading and a truncated
 * summary.
 *
 * The official site ships its own `SectionCardList` component; this is the local
 * equivalent, built from the same data (see `tools/sync/fetch-hardware.mjs`,
 * which writes the `items` array). Infima supplies `row`/`col--6`/`card`, so the
 * grid responds like the rest of the site (one column on narrow screens).
 */
export default function SectionCardList({items = []}: Props) {
  return (
    <section className="row">
      {items.map((item) => (
        <article className={clsx('col col--6', styles.cardColumn)} key={item.href}>
          <Link className={clsx('card padding--lg', styles.card)} to={item.href}>
            <h2 className={styles.title}>
              {item.icon ? (
                <span className={styles.icon} aria-hidden="true">
                  {item.icon}
                </span>
              ) : null}
              <span className={styles.titleText}>{item.title}</span>
            </h2>
            {item.description ? <p className={styles.description}>{item.description}</p> : null}
          </Link>
        </article>
      ))}
    </section>
  );
}
