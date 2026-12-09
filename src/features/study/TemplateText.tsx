import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { repository } from '../../db';
import type { NoteFields } from '../../db/types';
import { renderTemplate } from '../../lib/notes';

const Root = styled.div`
  white-space: pre-line;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.ink};
  font-family: ${({ theme }) => theme.font.sans};
  font-size: clamp(18px, 3vw, 30px);
  line-height: 1.5;
`;

const MediaWrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 100%;

  img {
    max-width: 100%;
    max-height: 240px;
    border: 1px solid ${({ theme }) => theme.color.line2};
    border-radius: ${({ theme }) => theme.radius.card};
  }

  audio {
    width: 100%;
    min-width: 220px;
  }
`;

function MediaBlock({ mediaId }: { mediaId: number }) {
  const [media, setMedia] = useState<{ url: string; mime: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    repository.getMedia(mediaId).then((record) => {
      if (cancelled || !record) return;
      objectUrl = URL.createObjectURL(new Blob([record.bytes], { type: record.mime }));
      setMedia({ url: objectUrl, mime: record.mime });
    }).catch(() => {
      // Missing media leaves the field blank instead of breaking the card.
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId]);

  if (!media) return null;

  if (media.mime.startsWith('image/')) {
    return (
      <MediaWrap onClick={(event) => event.stopPropagation()}>
        <img src={media.url} alt="Hình trong thẻ" />
      </MediaWrap>
    );
  }

  if (media.mime.startsWith('audio/')) {
    return (
      <MediaWrap onClick={(event) => event.stopPropagation()}>
        <audio controls src={media.url} />
      </MediaWrap>
    );
  }

  return null;
}

export interface TemplateTextProps {
  value: string;
  fields: NoteFields;
}

export function TemplateText({ value, fields }: TemplateTextProps) {
  const segments = renderTemplate(value, fields);

  return (
    <Root>
      {segments.map((segment, index) => {
        if (segment.kind === 'text') {
          return <span key={index}>{segment.text}</span>;
        }
        if (segment.kind === 'field') {
          return <span key={index}>{segment.value}</span>;
        }
        return <MediaBlock key={index} mediaId={segment.mediaId} />;
      })}
    </Root>
  );
}
