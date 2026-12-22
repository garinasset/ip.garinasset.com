import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";

import next from "next";

const app = next({ dev: false, hostname: "127.0.0.1" });
let server;
let baseUrl;

before(async () => {
  await app.prepare();
  server = createServer(app.getRequestHandler());
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) =>
      server.close((error) => error ? reject(error) : resolve()));
  }
  await app.close();
});

test("invalid query paths return 404", async () => {
  for (const path of ["/wp", "/blog", "/999.1.1.1", "/%252e%252e", "/%25"]) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 404, path);
  }
});

test("valid IPv4 and IPv6 query paths remain accessible", async () => {
  for (const [path, ip] of [
    ["8.8.8.8", "8.8.8.8"],
    ["2001:4860:4860::8888", "2001:4860:4860::8888"],
    ["2001%3A4860%3A4860%3A%3A8888", "2001:4860:4860::8888"],
  ]) {
    const response = await fetch(`${baseUrl}/${path}`);
    assert.equal(response.status, 200, ip);
    assert.ok((await response.text()).includes(ip), ip);
  }
});

test("special addresses show their type and RFC below the map", async () => {
  for (const [path, label, rfc] of [
    ["192.168.1.1", "私有 IPv4 地址", "RFC1918"],
    ["169.254.1.1", "IPv4 链路本地地址", "RFC3927"],
    ["::1", "IPv6 回环地址", "RFC4291"],
    ["2001:db8::1", "IPv6 文档示例地址", "RFC3849"],
    ["192.0.0.9", "PCP 任播地址", "RFC7723"],
    ["2001::1", "IPv6 Teredo 地址", "RFC4380"],
  ]) {
    const response = await fetch(`${baseUrl}/${path}`);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(label), path);
    assert.ok(html.includes(rfc), path);
    assert.doesNotMatch(html, /<div[^>]*class="world-map-status"/, path);
    assert.ok(!html.includes("暂无经纬度，无法显示位置"), path);
  }
});

test("queryable special addresses show metadata while the lookup loads", async () => {
  const response = await fetch(`${baseUrl}/192.0.0.9`);
  const html = await response.text();
  assert.match(html, /PCP 任播地址/);
  assert.match(html, /RFC7723/);
  assert.match(html, /正在加载位置/);
});

test("RFC references link separately to official documents", async () => {
  for (const [path, references] of [
    ["169.254.1.1", ["RFC3927"]],
    ["192.0.0.170", ["RFC8880", "RFC7050"]],
    ["192.0.0.9", ["RFC7723"]],
  ]) {
    const response = await fetch(`${baseUrl}/${path}`);
    const html = await response.text();
    for (const reference of references) {
      const link = `href="https://www.rfc-editor.org/rfc/${reference.toLowerCase()}.html"`;
      assert.ok(html.includes(link), `${path}: ${reference}`);
    }
  }
});
