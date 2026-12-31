package geeta.android;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Opens the site full screen in the phone's own browser (a Trusted Web Activity). The site keeps its own offline copy
 * once it has been opened. Before that, a phone without internet gets the helplines, which are inside the app.
 */
public class OpenActivity extends LauncherActivity {
    private static final String KEPT = "app";
    private static final String OPENED = "opened_online";

    @Override
    protected boolean shouldLaunchImmediately() {
        LongPress.offer(this);
        SharedPreferences kept = getSharedPreferences(KEPT, MODE_PRIVATE);
        if (online(this)) {
            kept.edit().putBoolean(OPENED, true).apply();
            return true;
        }
        if (kept.getBoolean(OPENED, false)) return true;
        startActivity(new Intent(this, HelplinesActivity.class).putExtra(HelplinesActivity.OFFLINE, true));
        finish();
        return false;
    }

    /** Another app may ask for any address. Only the site's own pages open here. */
    @Override
    protected Uri getLaunchingUrl() {
        Uri asked = getIntent().getData();
        if (asked != null && "https".equals(asked.getScheme()) && BuildConfig.HOST.equals(asked.getAuthority())) return asked;
        return page("");
    }

    static Uri page(String rest) {
        return Uri.parse("https://" + BuildConfig.HOST + "/" + rest);
    }

    static Intent to(Context context, String rest) {
        return new Intent(Intent.ACTION_VIEW, page(rest), context, OpenActivity.class);
    }

    static boolean online(Context context) {
        ConnectivityManager net = context.getSystemService(ConnectivityManager.class);
        NetworkCapabilities now = net.getNetworkCapabilities(net.getActiveNetwork());
        // INTERNET describes what the network offers. A sign-in page can still block the first visit.
        return now != null && now.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                && now.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }
}
