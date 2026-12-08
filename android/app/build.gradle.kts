plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val gameRoot = rootProject.projectDir.parentFile
val webBuild = rootProject.layout.buildDirectory.dir("web")
val buildGame by tasks.registering(Exec::class) {
    workingDir(gameRoot)
    environment("GITHUB_PAGES", "true")
    environment("VITE_ANDROID_WRAPPER", "true")
    inputs.files(fileTree(File(gameRoot, "src")), fileTree(File(gameRoot, "data")),
        fileTree(File(gameRoot, "public")))
    inputs.files(listOf("package.json", "package-lock.json", "index.html", "vite.config.js",
        "scripts/prepare-images.mjs").map { File(gameRoot, it) })
    outputs.dir(webBuild)
    val args = listOf("npm", "run", "build", "--", "--outDir", "android/build/web")
    if (System.getProperty("os.name").startsWith("Windows")) {
        commandLine(listOf("cmd", "/c") + args)
    } else commandLine(args)
}
val bundleGame by tasks.registering(Sync::class) {
    dependsOn(buildGame)
    from(webBuild) { exclude("service-worker.js") }
    into(layout.buildDirectory.dir("generated/gameAssets"))
}

android {
    namespace = "dev.kalle.crd"
    compileSdk = 36
    defaultConfig {
        applicationId = "dev.kalle.crd"
        minSdk = 28
        targetSdk = 36
        versionCode = 2
        versionName = "0.1.1"
    }
    signingConfigs.getByName("debug") { storeFile = rootProject.file(".signing/debug.keystore") }
    buildTypes.getByName("release") { signingConfig = signingConfigs.getByName("debug"); isDebuggable = false }
    buildFeatures { buildConfig = true }
    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/gameAssets"))
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
tasks.named("preBuild") { dependsOn(bundleGame) }

dependencies {
    implementation("androidx.activity:activity:1.11.0")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.webkit:webkit:1.14.0")
}
