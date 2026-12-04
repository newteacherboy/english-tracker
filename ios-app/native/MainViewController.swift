import UIKit
import WebKit
import Capacitor

// Uygulama içeriği canlı siteden gelir; sürüme bağlı yerel katman (reklam, üyelik, bildirim)
// paketle birlikte gelen native-runtime.js dosyasından sayfaya eklenir. Böylece eski (1.0) paketler
// bu kodu hiç çalıştırmaz, yeni paketler de web güncellemesini beklemez.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(DmBillingPlugin())
        guard let controller = webView?.configuration.userContentController else { return }
        // The web layer must not invoke a native picker on older app packages.
        let cameraUsage = Bundle.main.object(forInfoDictionaryKey: "NSCameraUsageDescription") as? String ?? ""
        let photoUsage = Bundle.main.object(forInfoDictionaryKey: "NSPhotoLibraryUsageDescription") as? String ?? ""
        let photoPickerSupported = !cameraUsage.isEmpty && !photoUsage.isEmpty
        let flags = "window.dmNativeRuntime=true;window.dmPhotoPickerSupported=\(photoPickerSupported ? "true" : "false");"
        controller.addUserScript(WKUserScript(source: flags, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        webView?.evaluateJavaScript(flags, completionHandler: nil)
        if let url = Bundle.main.url(forResource: "native-runtime", withExtension: "js"),
           let source = try? String(contentsOf: url, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
    }
}
