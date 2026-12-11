package com.dijimedu.ingilizce;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DmBillingPlugin.class);
        registerPlugin(DmRuntimePlugin.class);
        registerPlugin(DmPdfExportPlugin.class);
        registerPlugin(DmOrientationPlugin.class);
        registerPlugin(DmPapiSpeechPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
