import {
  JPEG_HEIGHT_OFFSET,
  JPEG_MARKER_LOOKAHEAD_BYTES,
  JPEG_MARKER_PREFIX,
  JPEG_MIN_BYTES,
  JPEG_MIN_SEGMENT_BYTES,
  JPEG_SEGMENT_HEADER_BYTES,
  JPEG_SOF_MARKER_MAX,
  JPEG_SOF_MARKER_MIN,
  JPEG_SOF_MIN_SEGMENT_BYTES,
  JPEG_SOS_MARKER,
  JPEG_START_MARKER,
  JPEG_WIDTH_OFFSET,
  PNG_HEIGHT_OFFSET,
  PNG_MIN_BYTES,
  PNG_SIGNATURE,
  PNG_WIDTH_OFFSET,
} from '../constant'
import type { ImageDimensions } from '../types'

function matchSignature(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value)
}

/**
 * 从 PNG/JPEG 文件头读取像素尺寸，不支持的格式返回 null。
 *
 * 只解析头部，避免为了校验尺寸把整张图解码进内存；三视图上传前用它
 * 提前拦截超大图片，避免服务端拒绝后用户白等一次上传。
 */
export function readImageDimensions(data: ArrayBuffer): ImageDimensions | null {
  const bytes = new Uint8Array(data)
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  if (bytes.length >= PNG_MIN_BYTES && matchSignature(bytes, PNG_SIGNATURE)) {
    return { width: view.getUint32(PNG_WIDTH_OFFSET), height: view.getUint32(PNG_HEIGHT_OFFSET) }
  }
  if (bytes.length < JPEG_MIN_BYTES || !matchSignature(bytes, JPEG_START_MARKER)) {
    return null
  }

  let offset = JPEG_SEGMENT_HEADER_BYTES
  while (offset + JPEG_MARKER_LOOKAHEAD_BYTES < bytes.length - JPEG_SEGMENT_HEADER_BYTES) {
    if (bytes[offset] !== JPEG_MARKER_PREFIX) {
      return null
    }
    const marker = bytes[offset + 1]
    if (marker === JPEG_SOS_MARKER) {
      return null
    }
    const length = view.getUint16(offset + JPEG_SEGMENT_HEADER_BYTES)
    if (
      length < JPEG_MIN_SEGMENT_BYTES ||
      offset + JPEG_SEGMENT_HEADER_BYTES + length > bytes.length
    ) {
      return null
    }
    if (
      marker >= JPEG_SOF_MARKER_MIN &&
      marker <= JPEG_SOF_MARKER_MAX &&
      length >= JPEG_SOF_MIN_SEGMENT_BYTES
    ) {
      return {
        height: view.getUint16(offset + JPEG_HEIGHT_OFFSET),
        width: view.getUint16(offset + JPEG_WIDTH_OFFSET),
      }
    }
    offset += JPEG_SEGMENT_HEADER_BYTES + length
  }
  return null
}
