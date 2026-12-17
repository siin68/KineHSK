package app.kinehsk.android;

import android.content.Intent;
import android.os.Bundle;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Always start at KineHSK. This app does not accept shared URLs or attachments. */
public final class MainActivity extends LauncherActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Keep the task flags and explicit component when the browser helper relaunches
        // our activity. It uses NEW_TASK to distinguish that launch from the first one.
        Intent launch = Intent.makeMainActivity(getComponentName());
        launch.setFlags(getIntent().getFlags()
                & (Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NEW_DOCUMENT));
        setIntent(launch);
        super.onCreate(savedInstanceState);
    }
}
