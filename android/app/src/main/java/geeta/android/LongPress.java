package geeta.android;

import android.content.Context;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;

import java.util.List;

/** What a long press on the app's icon offers. Made here and not in XML, so that the site's address stays in one place. */
final class LongPress {
    private LongPress() {}

    static void offer(Context context) {
        ShortcutManager manager = context.getSystemService(ShortcutManager.class);
        if (manager == null) return;
        Intent helplines = new Intent(Intent.ACTION_VIEW, null, context, HelplinesActivity.class);
        try {
            manager.setDynamicShortcuts(List.of(
                one(context, "helplines", R.string.helplines_short, helplines, 0),
                one(context, "today", R.string.today_short, OpenActivity.to(context, "#today"), 1),
                one(context, "read", R.string.read_short, OpenActivity.to(context, "#read"), 2)));
        } catch (IllegalStateException e) {
            // The phone is still locked after a restart, or this was asked too often. The app opens all the same.
        }
    }

    private static ShortcutInfo one(Context context, String id, int name, Intent intent, int rank) {
        return new ShortcutInfo.Builder(context, id)
            .setShortLabel(context.getString(name))
            .setIcon(Icon.createWithResource(context, R.mipmap.ic_launcher))
            .setIntent(intent)
            .setRank(rank)
            .build();
    }
}
