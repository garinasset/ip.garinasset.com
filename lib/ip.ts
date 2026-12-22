export function isValidIpAddress(value: string): boolean {
  if (!value || typeof value !== "string") {
    return false;
  }

  // IPv4
  const ipv4Parts = value.split(".");

  if (
    ipv4Parts.length === 4 &&
    ipv4Parts.every((part) => {
      const n = Number(part);

      return (
        String(n) === part &&
        n >= 0 &&
        n <= 255
      );
    })
  ) {
    return true;
  }

  // IPv6
  if (!/^[\da-f:.]+$/i.test(value)) {
    return false;
  }

  try {
    new URL(`http://[${value}]/`);
    return true;
  } catch {
    return false;
  }
}


export interface IpSpecialType {
  label: string;
  rfc: string;
  shouldQuery: boolean;
}

function addressBytes(ip: string): number[] {
  if (!ip.includes(":")) {
    return ip.split(".").map(Number);
  }

  const normalized = new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  const [left, right] = normalized.split("::");
  const leading = left ? left.split(":") : [];
  const trailing = right ? right.split(":") : [];
  const groups = right === undefined
    ? leading
    : [...leading, ...Array(8 - leading.length - trailing.length).fill("0"), ...trailing];
  return groups.flatMap((group) => {
    const value = parseInt(group, 16);
    return [value >> 8, value & 255];
  });
}

type SpecialRange = {
  prefix: string;
  label: string;
  rfc: string;
  shouldQuery?: true;
};

// IANA special-purpose registries, 2026-12-23. More-specific exceptions take precedence.
const specialRanges: SpecialRange[] = [
  { prefix: "0.0.0.0/8", label: "IPv4 本网络地址", rfc: "RFC791" },
  { prefix: "0.0.0.0/32", label: "IPv4 未指定地址", rfc: "RFC1122" },
  { prefix: "10.0.0.0/8", label: "私有 IPv4 地址", rfc: "RFC1918" },
  { prefix: "100.64.0.0/10", label: "运营商共享 IPv4 地址", rfc: "RFC6598" },
  { prefix: "127.0.0.0/8", label: "IPv4 回环地址", rfc: "RFC1122" },
  { prefix: "169.254.0.0/16", label: "IPv4 链路本地地址", rfc: "RFC3927" },
  { prefix: "172.16.0.0/12", label: "私有 IPv4 地址", rfc: "RFC1918" },
  { prefix: "192.0.0.0/24", label: "IPv4 协议分配地址", rfc: "RFC6890" },
  { prefix: "192.0.0.0/29", label: "IPv4 服务连续性地址", rfc: "RFC7335" },
  { prefix: "192.0.0.8/32", label: "IPv4 虚拟地址", rfc: "RFC7600" },
  { prefix: "192.0.0.9/32", label: "PCP 任播地址", rfc: "RFC7723", shouldQuery: true },
  { prefix: "192.0.0.10/32", label: "TURN 任播地址", rfc: "RFC8155", shouldQuery: true },
  { prefix: "192.0.0.170/32", label: "NAT64/DNS64 发现地址", rfc: "RFC8880 · RFC7050" },
  { prefix: "192.0.0.171/32", label: "NAT64/DNS64 发现地址", rfc: "RFC8880 · RFC7050" },
  { prefix: "192.0.2.0/24", label: "IPv4 文档示例地址", rfc: "RFC5737" },
  { prefix: "192.31.196.0/24", label: "AS112 IPv4 任播地址", rfc: "RFC7535", shouldQuery: true },
  { prefix: "192.52.193.0/24", label: "IPv4 AMT 地址", rfc: "RFC7450", shouldQuery: true },
  { prefix: "192.88.99.0/24", label: "IPv4 6to4 中继任播地址（已废弃）", rfc: "RFC7526", shouldQuery: true },
  { prefix: "192.88.99.2/32", label: "IPv4 6a44 中继地址", rfc: "RFC6751" },
  { prefix: "192.168.0.0/16", label: "私有 IPv4 地址", rfc: "RFC1918" },
  { prefix: "192.175.48.0/24", label: "AS112 直接委派 IPv4 地址", rfc: "RFC7534", shouldQuery: true },
  { prefix: "198.18.0.0/15", label: "IPv4 基准测试地址", rfc: "RFC2544" },
  { prefix: "198.51.100.0/24", label: "IPv4 文档示例地址", rfc: "RFC5737" },
  { prefix: "203.0.113.0/24", label: "IPv4 文档示例地址", rfc: "RFC5737" },
  { prefix: "224.0.0.0/4", label: "IPv4 组播地址", rfc: "RFC1112" },
  { prefix: "240.0.0.0/4", label: "IPv4 保留地址", rfc: "RFC1112" },
  { prefix: "255.255.255.255/32", label: "IPv4 受限广播地址", rfc: "RFC919 · RFC8190" },
  { prefix: "::1/128", label: "IPv6 回环地址", rfc: "RFC4291" },
  { prefix: "::/128", label: "IPv6 未指定地址", rfc: "RFC4291" },
  { prefix: "::ffff:0:0/96", label: "IPv4 映射 IPv6 地址", rfc: "RFC4291" },
  { prefix: "64:ff9b::/96", label: "IPv4/IPv6 转换地址", rfc: "RFC6052", shouldQuery: true },
  { prefix: "64:ff9b:1::/48", label: "本地 IPv4/IPv6 转换地址", rfc: "RFC8215" },
  { prefix: "100::/64", label: "IPv6 仅丢弃地址", rfc: "RFC6666" },
  { prefix: "100:0:0:1::/64", label: "IPv6 虚拟地址", rfc: "RFC9780" },
  { prefix: "2001::/23", label: "IPv6 协议分配地址", rfc: "RFC2928" },
  { prefix: "2001::/32", label: "IPv6 Teredo 地址", rfc: "RFC4380 · RFC8190", shouldQuery: true },
  { prefix: "2001:1::1/128", label: "PCP 任播地址", rfc: "RFC7723", shouldQuery: true },
  { prefix: "2001:1::2/128", label: "TURN 任播地址", rfc: "RFC8155", shouldQuery: true },
  { prefix: "2001:1::3/128", label: "DNS-SD 服务注册协议任播地址", rfc: "RFC9665", shouldQuery: true },
  { prefix: "2001:2::/48", label: "IPv6 基准测试地址", rfc: "RFC5180" },
  { prefix: "2001:3::/32", label: "IPv6 AMT 地址", rfc: "RFC7450", shouldQuery: true },
  { prefix: "2001:4:112::/48", label: "AS112 IPv6 任播地址", rfc: "RFC7535", shouldQuery: true },
  { prefix: "2001:10::/28", label: "IPv6 ORCHID 地址（已废弃）", rfc: "RFC4843", shouldQuery: true },
  { prefix: "2001:20::/28", label: "IPv6 ORCHIDv2 地址", rfc: "RFC7343", shouldQuery: true },
  { prefix: "2001:30::/28", label: "IPv6 无人机远程识别实体标签地址", rfc: "RFC9374", shouldQuery: true },
  { prefix: "2001:db8::/32", label: "IPv6 文档示例地址", rfc: "RFC3849" },
  { prefix: "2002::/16", label: "IPv6 6to4 地址", rfc: "RFC3056", shouldQuery: true },
  { prefix: "2620:4f:8000::/48", label: "AS112 直接委派 IPv6 地址", rfc: "RFC7534", shouldQuery: true },
  { prefix: "3fff::/20", label: "IPv6 文档示例地址", rfc: "RFC9637" },
  { prefix: "5f00::/16", label: "IPv6 SRv6 段标识地址", rfc: "RFC9602" },
  { prefix: "fc00::/7", label: "IPv6 唯一本地地址", rfc: "RFC4193 · RFC8190" },
  { prefix: "fe80::/10", label: "IPv6 链路本地地址", rfc: "RFC4291" },
  { prefix: "ff00::/8", label: "IPv6 组播地址", rfc: "RFC4291" },
];

const parsedSpecialRanges = specialRanges.map((range) => {
  const [address, length] = range.prefix.split("/");
  return { ...range, bytes: addressBytes(address), length: Number(length) };
}).sort((a, b) => b.length - a.length);

export function getIpSpecialType(ip: string): IpSpecialType | null {
  if (!isValidIpAddress(ip)) {
    return null;
  }

  const bytes = addressBytes(ip);
  const match = parsedSpecialRanges.find((range) => {
    if (bytes.length !== range.bytes.length) return false;
    const fullBytes = Math.floor(range.length / 8);
    const remaining = range.length % 8;
    return range.bytes.slice(0, fullBytes).every((byte, index) => byte === bytes[index])
      && (!remaining || (range.bytes[fullBytes] >> (8 - remaining)) === (bytes[fullBytes] >> (8 - remaining)));
  });
  return match ? {
    label: `${match.label} · ${match.prefix}`,
    rfc: match.rfc,
    shouldQuery: match.shouldQuery === true,
  } : null;
}


/**
 * 国家代码转国旗
 */
export function countryCodeToFlag(code: string): string {
  if (!code || code.length !== 2) {
    return "";
  }

  const first =
    code.toUpperCase().charCodeAt(0) -
    65 +
    0x1f1e6;

  const second =
    code.toUpperCase().charCodeAt(1) -
    65 +
    0x1f1e6;

  return String.fromCodePoint(first, second);
}


/**
 * 十进制度数转换为：
 *
 * 116°21′36.00″E
 * 39°54′55.80″N
 */
export function toDMS(
  deg: number | null | undefined,
  type: "lat" | "lon"
): string {
  if (deg === null || deg === undefined) {
    return "";
  }

  const absolute = Math.abs(deg);

  const d = Math.floor(absolute);

  const minutesFloat = (absolute - d) * 60;

  const m = Math.floor(minutesFloat);

  const s = ((minutesFloat - m) * 60).toFixed(2);

  let direction = "";

  if (type === "lat") {
    direction = deg >= 0 ? "N" : "S";
  } else {
    direction = deg >= 0 ? "E" : "W";
  }

  return `${d}°${m}′${s}″${direction}`;
}