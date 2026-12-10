package com.dijimedu.ingilizce;

import android.content.pm.ActivityInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DmOrientation")
public class DmOrientationPlugin extends Plugin {
    @PluginMethod
    public void setLandscape(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            int smallestWidth = getActivity().getResources().getConfiguration().smallestScreenWidthDp;
            boolean phone = smallestWidth > 0 && smallestWidth < 600;
            if (phone) {
                boolean landscape = Boolean.TRUE.equals(call.getBoolean("enabled"));
                int target = landscape ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
                if (getActivity().getRequestedOrientation() != target) {
                    getActivity().setRequestedOrientation(target);
                }
            }
            JSObject result = new JSObject();
            result.put("managed", phone);
            call.resolve(result);
        });
    }
}
