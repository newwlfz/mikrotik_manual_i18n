import React from 'react';
import clsx from 'clsx';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  filterDocCardListItems,
  useCurrentSidebarSiblings,
  useDocById,
} from '@docusaurus/plugin-content-docs/client';
import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';
import DocCard from '@theme/DocCard';
import styles from './styles.module.css';
import {localizeQuickGuideCardDescription, localizeQuickGuideCardLabel} from './localize.mjs';

type Props = {
  className?: string;
};

function QuickGuideDocCard({item, locale}: {item: PropSidebarItem; locale: string}) {
  const doc = useDocById(item.type === 'link' ? item.docId : undefined);
  if (item.type === 'link') {
    const description = item.description ?? doc?.description;
    return (
      <DocCard
        item={{
          ...item,
          label: localizeQuickGuideCardLabel(item.label, locale),
          ...(description === undefined
            ? {}
            : {description: localizeQuickGuideCardDescription(description, locale)}),
        }}
      />
    );
  }
  if (item.type === 'category') {
    return (
      <DocCard
        item={{
          ...item,
          label: localizeQuickGuideCardLabel(item.label, locale),
          ...(item.description === undefined
            ? {}
            : {description: localizeQuickGuideCardDescription(item.description, locale)}),
        }}
      />
    );
  }
  return <DocCard item={item} />;
}

/**
 * The Quick Guides landing page card grid.
 *
 * The 135 guide/safety pages stay in the English source bytes, so the
 * stock `DocCardList` would show their English label prefixes and PDF excerpt
 * on every locale. This wrapper reads the same current sidebar siblings and
 * localizes only the four fixed label prefixes and the one fixed description,
 * leaving model names and any unexpected text verbatim.
 */
export default function QuickGuideCardList({className}: Props = {}) {
  const {i18n} = useDocusaurusContext();
  const locale = i18n?.currentLocale ?? 'en';
  const items = filterDocCardListItems(useCurrentSidebarSiblings());
  return (
    <section className={clsx('row', className)}>
      {items.map((item, index) => (
        <article className={clsx(styles.docCardListItem, 'col col--6')} key={index}>
          <QuickGuideDocCard item={item} locale={locale} />
        </article>
      ))}
    </section>
  );
}
