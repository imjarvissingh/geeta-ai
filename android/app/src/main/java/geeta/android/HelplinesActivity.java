package geeta.android;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.widget.Toast;

/**
 * The helplines, inside the app itself: they open without internet, without a browser and before the site was ever seen.
 * A tap opens the phone's own dialler with the number in it. The person makes the call.
 */
public class HelplinesActivity extends Activity {
    static final String OFFLINE = "offline";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.helplines);
        // From Android 15 on, an app is drawn under the status bar and the bottom bar, so this keeps the words clear of them.
        View page = findViewById(R.id.page);
        page.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });

        dial(R.id.call_mind, R.string.number_mind);
        dial(R.id.call_emergency, R.string.number_emergency);
        dial(R.id.call_child, R.string.number_child);
        dial(R.id.call_mind_second, R.string.number_mind_second);
        findViewById(R.id.open).setOnClickListener(v -> open());
        findViewById(R.id.privacy).setOnClickListener(v -> startActivity(OpenActivity.to(this, "privacy")));
        findViewById(R.id.offline).setVisibility(getIntent().getBooleanExtra(OFFLINE, false) ? View.VISIBLE : View.GONE);
    }

    private void open() {
        if (OpenActivity.online(this)) {
            startActivity(OpenActivity.to(this, ""));
            finish();
        } else {
            findViewById(R.id.offline).setVisibility(View.VISIBLE);
            Toast.makeText(this, R.string.still_offline, Toast.LENGTH_LONG).show();
        }
    }

    private void dial(int row, int number) {
        String digits = getString(number).replace("-", "");
        findViewById(row).setOnClickListener(v -> {
            try {
                startActivity(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", digits, null)));
            } catch (ActivityNotFoundException e) {
                // A tablet without a phone app. The number is on the screen, to call from another phone.
                Toast.makeText(this, R.string.no_dialler, Toast.LENGTH_LONG).show();
            }
        });
    }
}
