// Config plugin Expo untuk mengarahkan seluruh repository Maven Central
// (root build.gradle, settings.gradle, dan semua subproject) ke mirror Google GCS
// serta mengecualikan modul lokal prebuilt Expo SDK 58 agar build EAS Android
// tidak terkena HTTP 429 dari repo.maven.apache.org.

const {
  withProjectBuildGradle,
  withSettingsGradle,
} = require("@expo/config-plugins");

const GOOGLE_MAVEN_MIRROR =
  "https://maven-central.storage-download.googleapis.com/maven2";
const INTERCEPTOR_MARKER = "// [withMavenCentralMirror]";

function replaceBareMavenCentral(contents, language) {
  const replacement =
    language === "kt"
      ? `maven {
      url = uri("${GOOGLE_MAVEN_MIRROR}")
      content {
        excludeGroupByRegex("expo\\\\.modules\\\\..*")
        excludeGroup("host.exp.exponent")
      }
    }`
      : `maven {
      url '${GOOGLE_MAVEN_MIRROR}'
      content {
        excludeGroupByRegex 'expo\\\\.modules\\\\..*'
        excludeGroup 'host.exp.exponent'
      }
    }`;

  return contents.replace(/\bmavenCentral\(\s*\)/g, replacement);
}

function appendLiveRepoInterceptor(contents, language) {
  if (contents.includes(INTERCEPTOR_MARKER)) {
    return contents;
  }

  // Hanya intercept project repositories (buildscript sudah dipatch statis oleh replaceBareMavenCentral).
  // Gunakan null-safe URL check, afterEvaluate aman (!state.executed), dan try/catch agar
  // repository yang belum terisi URL atau sudah terkunci tidak pernah menggagalkan evaluasi Gradle.
  const interceptor =
    language === "kt"
      ? `

${INTERCEPTOR_MARKER}
allprojects {
  val patchRepo = org.gradle.api.Action<org.gradle.api.artifacts.repositories.ArtifactRepository> {
    if (this is org.gradle.api.artifacts.repositories.MavenArtifactRepository) {
      val urlStr = url?.toString() ?: ""
      if (urlStr.contains("repo.maven.apache.org") || urlStr.contains("repo1.maven.org")) {
        try {
          setUrl("${GOOGLE_MAVEN_MIRROR}")
          content {
            excludeGroupByRegex("expo\\\\.modules\\\\..*")
            excludeGroup("host.exp.exponent")
          }
        } catch (_: Exception) {
          // Lewati repository yang sudah terkunci karena selesai digunakan
        }
      }
    }
  }
  repositories.all(patchRepo)
  if (!state.executed) {
    afterEvaluate {
      repositories.forEach { patchRepo.execute(it) }
    }
  }
}
`
      : `

${INTERCEPTOR_MARKER}
allprojects { proj ->
  def patchRepo = { repo ->
    if (repo instanceof org.gradle.api.artifacts.repositories.MavenArtifactRepository) {
      def urlStr = repo.url?.toString() ?: ''
      if (urlStr.contains('repo.maven.apache.org') || urlStr.contains('repo1.maven.org')) {
        try {
          repo.setUrl('${GOOGLE_MAVEN_MIRROR}')
          repo.content {
            excludeGroupByRegex 'expo\\\\.modules\\\\..*'
            excludeGroup 'host.exp.exponent'
          }
        } catch (Exception ignored) {
          // Lewati repository yang sudah terkunci karena selesai digunakan
        }
      }
    }
  }
  proj.repositories.all(patchRepo)
  if (!proj.state.executed) {
    proj.afterEvaluate {
      proj.repositories.each(patchRepo)
    }
  }
}
`;

  return contents + interceptor;
}

function withMavenCentralMirror(config) {
  config = withProjectBuildGradle(config, (mod) => {
    const replaced = replaceBareMavenCentral(
      mod.modResults.contents,
      mod.modResults.language
    );
    mod.modResults.contents = appendLiveRepoInterceptor(
      replaced,
      mod.modResults.language
    );
    return mod;
  });

  config = withSettingsGradle(config, (mod) => {
    mod.modResults.contents = replaceBareMavenCentral(
      mod.modResults.contents,
      mod.modResults.language
    );
    return mod;
  });

  return config;
}

module.exports = withMavenCentralMirror;
