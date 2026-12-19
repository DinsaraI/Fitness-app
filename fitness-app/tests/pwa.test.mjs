import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseRoute, sessionUrl, tabs } from '../src/routes.ts'

const site = new URL('https://dinsarai.github.io/Fitness-app/')
const assets = new URL('../public/', import.meta.url)
const manifest = JSON.parse(readFileSync(new URL('manifest.json', assets), 'utf8'))
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

test('Kinetix launches in standalone mode inside the GitHub Pages project', () => {
  assert.equal(manifest.name, 'Kinetix')
  assert.equal(manifest.short_name, 'Kinetix')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.theme_color, '#101114')
  assert.equal(manifest.background_color, manifest.theme_color)
  assert.equal(new URL(manifest.id, site.origin).href, site.href)
  for (const base of [site, new URL('http://localhost:5173/')]) {
    const file = new URL('manifest.json', base)
    const start = new URL(manifest.start_url, file)
    const scope = new URL(manifest.scope, file)
    assert.equal(start.href, base.href)
    assert.equal(scope.href, base.href)
    assert.equal(parseRoute(start.hash).page, 'login')
    const links = [...Object.keys(tabs).map(tab => '#/' + tab), sessionUrl('sample', 'calendar'),
      '#/register', '#/onboarding', '#access_token=example&type=signup']
    for (const link of links) assert.ok(new URL(link, start).href.startsWith(scope.href))
    for (const icon of manifest.icons) assert.equal(new URL(icon.src, file).href, base.href + icon.src)
  }
})

test('one manifest, touch icon and zoomable full-screen viewport are declared', () => {
  assert.equal(html.match(/rel="manifest"/g)?.length, 1)
  assert.match(html, /rel="manifest"[^>]*href="\/manifest\.json"/)
  assert.match(html, /rel="apple-touch-icon"[^>]*href="\/icons\/icon-180\.png"/)
  for (const name of ['viewport', 'theme-color', 'apple-mobile-web-app-capable', 'apple-mobile-web-app-status-bar-style']) {
    assert.equal(html.split('name="' + name + '"').length, 2)
  }
  assert.match(html, /viewport-fit=cover/)
  assert.doesNotMatch(html, /user-scalable=no|maximum-scale=/)
})

test('all launcher icons are opaque truecolor PNGs with the advertised dimensions', () => {
  for (const size of [180, 192, 512]) {
    const src = 'icons/icon-' + size + '.png'
    if (size !== 180) {
      const entry = manifest.icons.find(icon => icon.src === src)
      assert.equal(entry?.sizes, size + 'x' + size)
      assert.equal(entry.type, 'image/png')
      assert.equal(entry.purpose, 'any')
    }
    const png = readFileSync(new URL(src, assets))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.toString('ascii', 12, 16), 'IHDR')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
    assert.equal(png[25], 2)
    assert.ok(!png.includes('tRNS'))
  }
})
