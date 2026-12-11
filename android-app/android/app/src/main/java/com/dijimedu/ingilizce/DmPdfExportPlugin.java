package com.dijimedu.ingilizce;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.CompletableFuture;

@CapacitorPlugin(name = "DmPdfExport")
public class DmPdfExportPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        String filename = call.getString("filename", "");
        String data = call.getString("data", "");
        if (!filename.matches("[A-Za-z0-9-]{1,100}\\.pdf") ||
            !data.startsWith("JVBERi0") || data.length() > 32_000_000) {
            call.reject("Invalid PDF");
            return;
        }
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/pdf")
            .putExtra(Intent.EXTRA_TITLE, filename);
        startActivityForResult(call, picker, "saveResult");
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject response = new JSObject();
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            response.put("cancelled", true);
            call.resolve(response);
            return;
        }
        Uri destination = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || destination == null) {
            call.reject("No PDF destination");
            return;
        }
        CompletableFuture.runAsync(() -> {
            try (OutputStream output = getContext().getContentResolver().openOutputStream(destination)) {
                if (output == null) throw new IOException("PDF destination is unavailable");
                output.write(Base64.decode(call.getString("data"), Base64.DEFAULT));
            } catch (IOException | IllegalArgumentException | SecurityException error) {
                call.reject("Could not save PDF", error);
                return;
            }
            response.put("saved", true);
            call.resolve(response);
        });
    }
}
