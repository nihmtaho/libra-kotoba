import type { IpadicFeatures, Tokenizer } from '@sglkc/kuromoji';

const DICTIONARY_PATH = '/kuromoji/';

interface DynamicDictionaries {
  loadTrie(base: Int32Array, check: Int32Array): void;
  loadTokenInfoDictionaries(tid: Uint8Array, pos: Uint8Array, map: Uint8Array): void;
  loadConnectionCosts(costs: Int16Array): void;
  loadUnknownDictionaries(
    unk: Uint8Array,
    unkPos: Uint8Array,
    unkMap: Uint8Array,
    cat: Uint8Array,
    compat: Uint32Array,
    invoke: Uint8Array,
  ): void;
}

type DictionariesConstructor = new () => DynamicDictionaries;
type TokenizerConstructor = new (dictionaries: DynamicDictionaries) => Tokenizer<IpadicFeatures>;

interface ConstructorModule<C> {
  default?: C;
}

function constructorOf<C>(module: ConstructorModule<C>): C {
  return (module.default ?? module) as C;
}

async function fetchDictionary(name: string): Promise<ArrayBuffer> {
  const response = await fetch(`${DICTIONARY_PATH}${name}`);
  if (!response.ok) throw new Error(`Không tải được ${name}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes.buffer;

  // Vite serves .gz files with Content-Encoding, so the browser may already
  // have decompressed them. Only gunzip the bytes that are still gzipped.
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

async function loadTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  // @ts-expect-error untyped internal CommonJS module
  const dictionariesModule = await import('@sglkc/kuromoji/src/dict/DynamicDictionaries.js');
  // @ts-expect-error untyped internal CommonJS module
  const tokenizerModule = await import('@sglkc/kuromoji/src/Tokenizer.js');
  const DynamicDictionaries = constructorOf<DictionariesConstructor>(dictionariesModule);
  const TokenizerClass = constructorOf<TokenizerConstructor>(tokenizerModule);

  const [
    [base, check],
    [tid, tidPos, tidMap],
    costs,
    [unk, unkPos, unkMap, cat, compat, invoke],
  ] = await Promise.all([
    Promise.all([fetchDictionary('base.dat.gz'), fetchDictionary('check.dat.gz')]),
    Promise.all([
      fetchDictionary('tid.dat.gz'),
      fetchDictionary('tid_pos.dat.gz'),
      fetchDictionary('tid_map.dat.gz'),
    ]),
    fetchDictionary('cc.dat.gz'),
    Promise.all([
      fetchDictionary('unk.dat.gz'),
      fetchDictionary('unk_pos.dat.gz'),
      fetchDictionary('unk_map.dat.gz'),
      fetchDictionary('unk_char.dat.gz'),
      fetchDictionary('unk_compat.dat.gz'),
      fetchDictionary('unk_invoke.dat.gz'),
    ]),
  ]);

  const dictionaries = new DynamicDictionaries();
  dictionaries.loadTrie(new Int32Array(base), new Int32Array(check));
  dictionaries.loadTokenInfoDictionaries(
    new Uint8Array(tid),
    new Uint8Array(tidPos),
    new Uint8Array(tidMap),
  );
  dictionaries.loadConnectionCosts(new Int16Array(costs));
  dictionaries.loadUnknownDictionaries(
    new Uint8Array(unk),
    new Uint8Array(unkPos),
    new Uint8Array(unkMap),
    new Uint8Array(cat),
    new Uint32Array(compat),
    new Uint8Array(invoke),
  );

  return new TokenizerClass(dictionaries);
}

let tokenizerPromise: Promise<Tokenizer<IpadicFeatures>> | null = null;

function getTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  if (!tokenizerPromise) {
    tokenizerPromise = loadTokenizer().catch((error: unknown) => {
      tokenizerPromise = null;
      throw error;
    });
  }
  return tokenizerPromise;
}

function toHiragana(value: string): string {
  return value.replace(/[\u30a1-\u30f6]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60));
}

const KANJI = /[\u4e00-\u9faf々]/;

export async function suggestReading(text: string): Promise<string> {
  const tokenizer = await getTokenizer();
  return tokenizer.tokenize(text)
    .map((token) => {
      const surface = token.surface_form;
      const reading = token.reading;
      if (!reading || reading === '*' || !KANJI.test(surface)) return surface;
      const hiragana = toHiragana(reading);
      return hiragana === surface ? surface : `${surface}[${hiragana}]`;
    })
    .join('');
}
