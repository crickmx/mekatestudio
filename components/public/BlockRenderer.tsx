'use client';

import type { Block } from '@/lib/blocks/types';
import { normalizeBlocks } from '@/lib/blocks/types';
import type { Site, Page } from '@/lib/supabase/types';
import { HeroBlock } from './blocks/HeroBlock';
import { TextSectionBlock } from './blocks/TextSectionBlock';
import { FeatureGridBlock } from './blocks/FeatureGridBlock';
import { CTABlock } from './blocks/CTABlock';
import { ContactFormBlock } from './blocks/ContactFormBlock';
import { FAQBlock } from './blocks/FAQBlock';
import { ImageTextBlock } from './blocks/ImageTextBlock';
import { TestimonialsBlock } from './blocks/TestimonialsBlock';
import { VisualCloneSectionBlock } from './blocks/VisualCloneSectionBlock';

interface Props {
  blocks: Block[];
  site: Site;
  page: Page;
}

export function BlockRenderer({ blocks, site, page: _page }: Props) {
  const normalized = normalizeBlocks(blocks);
  return (
    <div>
      {normalized.map((block, i) => {
        switch (block.type) {
          case 'hero':
            return <HeroBlock key={i} data={block.data} site={site} />;
          case 'text_section':
            return <TextSectionBlock key={i} data={block.data} site={site} />;
          case 'feature_grid':
            return <FeatureGridBlock key={i} data={block.data} site={site} />;
          case 'cta':
            return <CTABlock key={i} data={block.data} site={site} />;
          case 'contact_form':
            return <ContactFormBlock key={i} data={block.data} site={site} />;
          case 'faq':
            return <FAQBlock key={i} data={block.data} site={site} />;
          case 'image_text':
            return <ImageTextBlock key={i} data={block.data} site={site} />;
          case 'testimonials':
            return <TestimonialsBlock key={i} data={block.data} site={site} />;
          case 'visual_clone_section':
            return <VisualCloneSectionBlock key={i} data={block.data} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
