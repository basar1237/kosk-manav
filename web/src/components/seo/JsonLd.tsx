// schema.org yapılandırılmış verisini <script type="application/ld+json"> olarak basar.
// JSON.stringify XSS'e karşı güvenli değildir: "<" karakteri \u003c'ye çevrilir ki CMS'ten
// gelen bir metin "</script>" ile etiketi kapatamasın (Next JSON-LD rehberindeki yöntem).
type Props = { data: Record<string, unknown> | Record<string, unknown>[] }

export const serializeJsonLd = (data: Props['data']) =>
  JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

export function JsonLd({ data }: Props) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
}
