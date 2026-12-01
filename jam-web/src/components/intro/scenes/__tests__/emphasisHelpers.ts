import { parseEmphasis } from '../../motion/emphasis'

/** 문구 데이터의 `{{…}}` 표식을 뗀 화면 글자 (티켓 20261201_1851) */
export const plain = (raw: string): string => parseEmphasis(raw).text

/** 오렌지 강조 span을 벗겨 글자만 남긴다. 장면 시험이 문구를 한 덩어리로 찾을 때 쓴다(색 자체는 emphasis 시험이 본다) */
export const unwrapEmphasis = (html: string): string =>
  html
    .replace(/<span class="text-point-text">([^<]*)<\/span>/g, '$1')
    // 강조 구간이 있는 글자를 한 줄로 묶는 속성 없는 span(EmphasisText)도 벗긴다
    .replace(/<span>([^<]*)<\/span>/g, '$1')
