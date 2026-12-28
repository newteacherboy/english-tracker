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
    public void save(PluginCall call) { exportFile(call, false); }

    @PluginMethod
    public void saveImage(PluginCall call) { exportFile(call, true); }

    @PluginMethod
    public void saveDocument(PluginCall call) { exportFile(call, false, true); }

    private void exportFile(PluginCall call, boolean image) { exportFile(call, image, false); }

    private void exportFile(PluginCall call, boolean image, boolean document) {
        String filename = call.getString("filename", "");
        String data = call.getString("data", "");
        String pattern = document ? "[A-Za-z0-9-]{1,100}\\.(zip|docx|mp3|csv)" :
            (image ? "[A-Za-z0-9-]{1,100}\\.png" : "[A-Za-z0-9-]{1,100}\\.pdf");
        if (!filename.matches(pattern) || data.isEmpty() || data.length() > 32_000_000) {
            call.reject("Invalid document");
            return;
        }
        String mime;
        boolean valid;
        switch (filename.substring(filename.lastIndexOf('.') + 1)) {
            case "pdf": mime = "application/pdf"; valid = data.startsWith("JVBERi0"); break;
            case "png": mime = "image/png"; valid = data.startsWith("iVBORw0KGgo"); break;
            case "zip": mime = "application/zip"; valid = data.startsWith("UEsDB"); break;
            case "docx": mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"; valid = data.startsWith("UEsDB"); break;
            case "csv": mime = "text/csv"; valid = data.startsWith("77u/") || data.startsWith("a29k"); break;
            case "mp3": mime = "audio/mpeg"; valid = data.startsWith("SUQz") || data.startsWith("//") || data.startsWith("/+"); break;
            default: call.reject("Invalid document"); return;
        }
        if (!valid) { call.reject("Invalid document"); return; }
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime)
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
            call.reject("No Document destination");
            return;
        }
        CompletableFuture.runAsync(() -> {
            try (OutputStream output = getContext().getContentResolver().openOutputStream(destination)) {
                if (output == null) throw new IOException("Document destination is unavailable");
                output.write(Base64.decode(call.getString("data"), Base64.DEFAULT));
            } catch (IOException | IllegalArgumentException | SecurityException error) {
                call.reject("Could not save document", error);
                return;
            }
            response.put("saved", true);
            call.resolve(response);
        });
    }
}
