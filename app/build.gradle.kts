plugins { id("com.android.application") }

// Houtenhuiz Development Studio release signing. The key is never stored in the repository.
val studioKeystore = System.getenv("HOUTENHUIZ_KEYSTORE") ?: ""
val studioStorePass = System.getenv("HOUTENHUIZ_STORE_PASSWORD") ?: ""
val hasStudioKey = studioKeystore.isNotEmpty() && studioStorePass.isNotEmpty() && file(studioKeystore).exists()
val build = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "za.co.houtenhuiz.wordlay"
    compileSdk = 36
    defaultConfig {
        applicationId = "za.co.houtenhuiz.wordlay"
        minSdk = 26
        targetSdk = 35
        versionCode = build
        versionName = "1.3.$build"
    }
    signingConfigs {
        if (hasStudioKey) create("studio") {
            storeFile = file(studioKeystore)
            storePassword = studioStorePass
            keyAlias = System.getenv("HOUTENHUIZ_KEY_ALIAS") ?: "houtenhuiz"
            keyPassword = studioStorePass
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (hasStudioKey) "studio" else "debug")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    lint { checkReleaseBuilds = false; abortOnError = false }
}

dependencies {
    implementation("com.google.android.gms:play-services-nearby:19.5.0")
    implementation("androidx.core:core:1.15.0")
}
