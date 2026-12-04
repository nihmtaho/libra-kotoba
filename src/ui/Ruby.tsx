import { Fragment } from 'react';
import { parseFurigana } from '../lib/notes';

export interface RubyTextProps {
  value: string;
}

export function RubyText({ value }: RubyTextProps) {
  return (
    <>
      {parseFurigana(value).map((segment, index) => (
        segment.reading
          ? <ruby key={index}>{segment.text}<rt>{segment.reading}</rt></ruby>
          : <Fragment key={index}>{segment.text}</Fragment>
      ))}
    </>
  );
}
