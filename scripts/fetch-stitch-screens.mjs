#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const API_KEY = process.env.STITCH_API_KEY;
if (!API_KEY) {
  console.error('STITCH_API_KEY is required');
  process.exit(1);
}

const PROJECT_ID = '8535324074505786167';
const SCREENS = [
  ['login-premium-red', '476623f5a85549e4af56ff26fae4dda2'],
  ['job-details-premium-red', '8f1206e90dc9427db9029459617f0474'],
  ['diagnosis-premium-red', 'e9b6ecfa2f9f47e6bf2f7ae48b1d3a25'],
  ['payment-premium-red', '9bd09d6704264027b2ab9b62dbf28207'],
  ['todays-schedule-premium-red', '5c92fab6770e4b708fa0ea8686579d5d'],
  ['login-bauhaus', '0152e8f89bb541619792f1380f67cd5f'],
  ['profile-setup-bauhaus', '10538ec39f5e4fc2866df166e6fb52b0'],
  ['permissions-bauhaus', 'bb62746389d94531a01c067d5d0315ff'],
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stitchDir = join(root, 'stitch');
const screensDir = join(stitchDir, 'screens');

async function callStitch(tool, args) {
  const res = await fetch('https://stitch.googleapis.com/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': API_KEY,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: tool, arguments: args },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.error) throw new Error(JSON.stringify(json.error));
  if (json.result?.isError) {
    throw new Error(json.result.content?.[0]?.text ?? 'Unknown Stitch error');
  }
  return json.result;
}

function parseScreen(result) {
  if (result.structuredContent) return result.structuredContent;
  const text = result.content?.[0]?.text;
  if (!text) throw new Error(`No screen content: ${JSON.stringify(result)}`);
  return JSON.parse(text);
}

async function curlDownload(url, dest) {
  await execFileAsync('curl', ['-fsSL', url, '-o', dest]);
}

async function fetchProject() {
  const result = await callStitch('get_project', { name: `projects/${PROJECT_ID}` });
  const project = parseScreen(result);
  await writeFile(join(stitchDir, 'project.json'), JSON.stringify(project, null, 2));

  if (project.designTheme?.designMd) {
    await writeFile(join(stitchDir, 'DESIGN.md'), project.designTheme.designMd);
    console.log('Saved stitch/DESIGN.md');
  }

  const designDir = join(screensDir, 'design-system');
  await mkdir(designDir, { recursive: true });
  await writeFile(join(designDir, 'metadata.json'), JSON.stringify(project.designTheme ?? {}, null, 2));

  const thumbUrl = project.thumbnailScreenshot?.downloadUrl;
  if (thumbUrl) {
    await curlDownload(thumbUrl, join(designDir, 'thumbnail.png'));
    console.log('Saved design-system/thumbnail.png');
  }

  return project;
}

async function fetchScreen(slug, screenId) {
  console.log(`Fetching ${slug} (${screenId})...`);
  const result = await callStitch('get_screen', { projectId: PROJECT_ID, screenId });
  const screen = parseScreen(result);
  const screenDir = join(screensDir, slug);
  await mkdir(screenDir, { recursive: true });

  await writeFile(join(screenDir, 'metadata.json'), JSON.stringify(screen, null, 2));

  const htmlUrl = screen.htmlCode?.downloadUrl;
  const imageUrl = screen.screenshot?.downloadUrl;

  if (htmlUrl) {
    await curlDownload(htmlUrl, join(screenDir, 'screen.html'));
    console.log(`  saved screen.html`);
  }

  if (imageUrl) {
    await curlDownload(imageUrl, join(screenDir, 'screenshot.png'));
    console.log(`  saved screenshot.png`);
  }

  return {
    slug,
    screenId,
    title: screen.title,
    width: screen.width,
    height: screen.height,
    deviceType: screen.deviceType,
    htmlPath: htmlUrl ? `screens/${slug}/screen.html` : null,
    imagePath: imageUrl ? `screens/${slug}/screenshot.png` : null,
  };
}

async function main() {
  await mkdir(screensDir, { recursive: true });

  const project = await fetchProject();
  const manifest = {
    projectId: PROJECT_ID,
    projectTitle: project.title ?? 'Fixxer Technician App UI Flow',
    fetchedAt: new Date().toISOString(),
    designSystem: {
      note: 'Design system asset ID is a Stitch asset stub; tokens saved from project.designTheme',
      assetStubId: 'asset-stub-assets_b329426475ad4d9f9c54f7a1e00c6f02',
      designMdPath: 'DESIGN.md',
      metadataPath: 'screens/design-system/metadata.json',
      thumbnailPath: 'screens/design-system/thumbnail.png',
    },
    screens: [],
  };

  for (const [slug, screenId] of SCREENS) {
    const entry = await fetchScreen(slug, screenId);
    manifest.screens.push(entry);
  }

  await writeFile(join(stitchDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Done. ${manifest.screens.length} screens + design system saved under stitch/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
