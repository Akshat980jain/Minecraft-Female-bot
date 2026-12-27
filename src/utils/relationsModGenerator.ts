import type { GeneratedFile } from '../types/mod';
import {
  sanitizeRelationsModId,
  sanitizeRelationsPackage,
  type RelationsModConfig,
} from '../types/relationsMod';
import { RELATIONS_RAW_SOURCE_FILES } from './relationsModSourceData';

function classifyLanguage(path: string): GeneratedFile['language'] {
  if (path.endsWith('.java')) return 'java';
  if (path.endsWith('.json')) return 'json';
  if (path.endsWith('.gradle')) return 'groovy';
  if (path.endsWith('.properties')) return 'properties';
  if (path.endsWith('.md')) return 'markdown';
  return 'text';
}

function classifyCategory(path: string): GeneratedFile['category'] {
  if (path.startsWith('build.gradle') || path.startsWith('settings.gradle') || path.startsWith('gradle.properties') || path.startsWith('.github/')) {
    return 'build';
  }
  if (path.startsWith('config/')) return 'config';
  if (path.includes('/mixin/')) return 'mixin';
  if (path.startsWith('src/client/')) return 'client';
  if (path.includes('/data/')) return 'data';
  if (path.endsWith('.md') || path === 'LICENSE') return 'docs';
  return 'common';
}

function describeFile(path: string): string {
  if (path === 'gradle.properties') return 'Minecraft 26.2 / Java 25 / Fabric Loom 1.20.2 version configuration.';
  if (path === 'build.gradle') return 'Split main/client Fabric Loom build script with GameTest runner.';
  if (path === 'settings.gradle') return 'Fabric Maven repository setup for Gradle 9.9.4.';
  if (path === '.github/workflows/build.yml') return 'GitHub Actions CI/CD workflow running 9 GameTests and compiling the .jar.';
  if (path === 'config/villagerrelations.json') return 'Tunable thresholds for affection, gifts, divorce, mourning, standing & elections.';
  if (path === 'README.md') return 'Complete build guide and system overview for Villager Relations.';
  if (path.includes('fabric.mod.json')) return 'Fabric mod manifest with main, client, and gametest entrypoints.';
  if (path.includes('mixins.json')) return 'Java 25 Mixin configuration manifest.';
  if (path.includes('GameTests')) return '9 automated Fabric GameTests matching specification section 21.1.';
  if (path.startsWith('src/client/')) return 'Client-side screen, renderer mixin, or initialization class.';
  if (path.includes('/recipe/')) return 'Crafting recipe JSON for Minecraft 26.2.';
  if (path.includes('/advancement/')) return 'Custom advancement definition JSON.';
  if (path.includes('/blockstates/')) return 'Blockstate definition JSON.';
  if (path.includes('/models/')) return 'Block/item model JSON.';
  if (path.includes('lang/en_us.json')) return 'English localization strings for blocks, items, screens & advancements.';
  return 'Extracted standalone Villager Relations Fabric 26.2 source file.';
}

/**
 * Generates the complete standalone Villager Relations (`villagerrelations`) Fabric 26.2 project
 * directly from the code extracted from https://github.com/Akshat980jain/New-18-mods.git,
 * applying live Studio overrides to `gradle.properties`, `config/villagerrelations.json`, and `fabric.mod.json`.
 */
export function generateRelationsModFiles(config: RelationsModConfig): GeneratedFile[] {
  const modId = sanitizeRelationsModId(config.modId);
  const pkg = sanitizeRelationsPackage(config.packageName);

  const liveGradleProps = `# Minecraft & Fabric Loom Configuration for Villager Relations (Unobfuscated MC 26.2)
org.gradle.jvmargs=-Xmx2G
org.gradle.parallel=true

# Mod Metadata
mod_version=${config.modVersion}
maven_group=${pkg}
archives_base_name=${modId}-fabric-26_2

# Target Versions (Minecraft 26.2 requires Java 25, unobfuscated Mojang names, and Loom 1.20.x)
minecraft_version=${config.minecraftVersion}
loader_version=${config.fabricLoaderVersion}
fabric_api_version=${config.fabricApiVersion}
loom_version=${config.loomVersion}
java_version=${config.javaTarget}
`;

  const liveConfigJson = JSON.stringify(
    {
      ...config.rules,
      guideBook: {
        giveOnFirstJoin: config.giveGuideBookOnJoin,
      },
    },
    null,
    2,
  );

  return RELATIONS_RAW_SOURCE_FILES.map(([relPath, rawContent]) => {
    let content = rawContent;
    if (relPath === 'gradle.properties') {
      content = liveGradleProps;
    } else if (relPath === 'config/villagerrelations.json') {
      content = liveConfigJson;
    } else if (relPath === 'src/main/resources/fabric.mod.json') {
      try {
        const parsed = JSON.parse(rawContent) as Record<string, unknown>;
        parsed.name = config.modName;
        const depends = (parsed.depends as Record<string, string> | undefined) ?? {};
        const loaderFloor = config.fabricLoaderVersion === '0.19.5' ? '0.18.4' : config.fabricLoaderVersion;
        depends.fabricloader = `>=${loaderFloor}`;
        depends.minecraft = `~${config.minecraftVersion}`;
        depends.java = `>=${config.javaTarget}`;
        parsed.depends = depends;
        content = JSON.stringify(parsed, null, 2);
      } catch {
        content = rawContent;
      }
    }

    const name = relPath.split('/').pop() ?? relPath;
    return {
      path: relPath,
      name,
      language: classifyLanguage(relPath),
      category: classifyCategory(relPath),
      content,
      description: describeFile(relPath),
    };
  });
}
