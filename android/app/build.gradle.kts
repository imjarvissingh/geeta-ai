plugins {
    id("com.android.application")
}

fun fact(name: String): String = providers.gradleProperty("geeta.$name").get()
val host = fact("host")

android {
    // The code's own package. It is not the app's id and never has to change with it.
    namespace = "geeta.android"
    compileSdk = 36

    defaultConfig {
        applicationId = fact("appId")
        minSdk = 26
        // Google Play takes new apps only with 36 or higher since 31 August 2026.
        targetSdk = 36
        versionCode = fact("versionCode").toInt()
        versionName = fact("versionName")
        manifestPlaceholders["host"] = host
        buildConfigField("String", "HOST", "\"$host\"")
        // The app's half of the link between app and site. The site's half is /.well-known/assetlinks.json.
        val statement = """[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"web","site":"https://$host"}}]"""
        resValue("string", "asset_statements", statement.replace("\"", "\\\""))
    }

    buildFeatures {
        buildConfig = true
        resValues = true
    }

    buildTypes {
        debug {
            // Sits beside the real app on one phone.
            applicationIdSuffix = ".test"
            versionNameSuffix = "-test"
        }
        release {
            // Left unsigned on purpose. The workflow's own job signs it, away from Gradle and every library (docs/ANDROID.md).
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = true
        // A newer library is not a fault in this code. Versions are raised on purpose, one at a time.
        disable += setOf("GradleDependency", "AndroidGradlePluginVersion", "NewerVersionAvailable", "OldTargetApi")
    }
}

dependencies {
    // Google's library for opening a site you own full screen in the phone's own browser.
    implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.6.2")
}
