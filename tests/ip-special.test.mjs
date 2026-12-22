import assert from "node:assert/strict";
import test from "node:test";

import { getIpSpecialType } from "../lib/ip.ts";

test("classifies special IPv4 ranges and their boundaries", () => {
  for (const [ip, prefix] of [
    ["0.0.0.0", "0.0.0.0/32"],
    ["10.255.255.255", "10.0.0.0/8"],
    ["100.127.255.255", "100.64.0.0/10"],
    ["172.31.255.255", "172.16.0.0/12"],
    ["192.0.0.8", "192.0.0.8/32"],
    ["192.0.0.170", "192.0.0.170/32"],
    ["192.168.1.1", "192.168.0.0/16"],
    ["198.19.255.255", "198.18.0.0/15"],
    ["224.0.0.1", "224.0.0.0/4"],
    ["255.255.255.255", "255.255.255.255/32"],
  ]) {
    assert.ok(getIpSpecialType(ip)?.label.endsWith(prefix), ip);
  }
});

test("classifies IPv6 regardless of compression, case, or embedded IPv4", () => {
  for (const [ip, prefix] of [
    ["0:0:0:0:0:0:0:1", "::1/128"],
    ["::", "::/128"],
    ["::ffff:192.168.1.1", "::ffff:0:0/96"],
    ["64:ff9b:1::1", "64:ff9b:1::/48"],
    ["100:0:0:1::", "100:0:0:1::/64"],
    ["2001:DB8:ffff::1", "2001:db8::/32"],
    ["3fff:fff::1", "3fff::/20"],
    ["fdff::1", "fc00::/7"],
    ["febf::1", "fe80::/10"],
    ["ff02::1", "ff00::/8"],
  ]) {
    assert.ok(getIpSpecialType(ip)?.label.endsWith(prefix), ip);
  }
});

test("ordinary public addresses are not classified as special", () => {
  for (const ip of [
    "8.8.8.8", "100.63.255.255", "100.128.0.0", "172.32.0.0",
    "2001:db80::1", "3fff:1000::1", "fec0::1",
    "2001:4860:4860::8888",
  ]) {
    assert.equal(getIpSpecialType(ip), null, ip);
  }
});

test("special address types expose the RFCs for the most specific prefix", () => {
  for (const [ip, label, rfc] of [
    ["10.1.2.3", "私有 IPv4 地址 · 10.0.0.0/8", "RFC1918"],
    ["169.254.1.1", "IPv4 链路本地地址 · 169.254.0.0/16", "RFC3927"],
    ["192.0.0.8", "IPv4 虚拟地址 · 192.0.0.8/32", "RFC7600"],
    ["192.0.0.170", "NAT64/DNS64 发现地址 · 192.0.0.170/32", "RFC8880 · RFC7050"],
    ["255.255.255.255", "IPv4 受限广播地址 · 255.255.255.255/32", "RFC919 · RFC8190"],
    ["::1", "IPv6 回环地址 · ::1/128", "RFC4291"],
    ["2001:2::1", "IPv6 基准测试地址 · 2001:2::/48", "RFC5180"],
    ["3fff::1", "IPv6 文档示例地址 · 3fff::/20", "RFC9637"],
    ["5f00::1", "IPv6 SRv6 段标识地址 · 5f00::/16", "RFC9602"],
  ]) {
    assert.deepEqual(getIpSpecialType(ip), { label, rfc, shouldQuery: false }, ip);
  }
});

test("globally reachable and uncertain special addresses retain their types and remain queryable", () => {
  for (const [ip, label, rfc] of [
    ["192.0.0.9", "PCP 任播地址 · 192.0.0.9/32", "RFC7723"],
    ["192.0.0.10", "TURN 任播地址 · 192.0.0.10/32", "RFC8155"],
    ["192.88.99.1", "IPv4 6to4 中继任播地址（已废弃） · 192.88.99.0/24", "RFC7526"],
    ["64:ff9b::1", "IPv4/IPv6 转换地址 · 64:ff9b::/96", "RFC6052"],
    ["2001::1", "IPv6 Teredo 地址 · 2001::/32", "RFC4380 · RFC8190"],
    ["2001:1::1", "PCP 任播地址 · 2001:1::1/128", "RFC7723"],
    ["2001:3::1", "IPv6 AMT 地址 · 2001:3::/32", "RFC7450"],
    ["2001:10::1", "IPv6 ORCHID 地址（已废弃） · 2001:10::/28", "RFC4843"],
    ["2001:20::1", "IPv6 ORCHIDv2 地址 · 2001:20::/28", "RFC7343"],
    ["2002::1", "IPv6 6to4 地址 · 2002::/16", "RFC3056"],
  ]) {
    assert.deepEqual(getIpSpecialType(ip), { label, rfc, shouldQuery: true }, ip);
  }
  assert.equal(getIpSpecialType("192.88.99.2")?.shouldQuery, false);
  assert.equal(getIpSpecialType("2001:2::1")?.shouldQuery, false);
});

test("private and local addresses do not trigger a lookup", () => {
  for (const ip of [
    "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1",
    "127.0.0.1", "169.254.1.1", "::1", "fc00::1", "fdff::1", "fe80::1",
  ]) {
    assert.equal(getIpSpecialType(ip)?.shouldQuery, false, ip);
  }
});
