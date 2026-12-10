import UIKit
import WebKit
import Capacitor

// Uygulama içeriği canlı siteden gelir; sürüme bağlı yerel katman (reklam, üyelik, bildirim)
// paketle birlikte gelen native-runtime.js dosyasından sayfaya eklenir. Böylece eski (1.0) paketler
// bu kodu hiç çalıştırmaz, yeni paketler de web güncellemesini beklemez.
class MainViewController: CAPBridgeViewController {
    private var gameLandscape = false

    override open var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        guard UIDevice.current.userInterfaceIdiom == .phone else { return super.supportedInterfaceOrientations }
        return gameLandscape ? .landscape : .portrait
    }

    fileprivate func setGameLandscape(_ enabled: Bool) -> Bool {
        guard UIDevice.current.userInterfaceIdiom == .phone else { return false }
        guard gameLandscape != enabled else { return true }
        gameLandscape = enabled
        if #available(iOS 16.0, *) {
            setNeedsUpdateOfSupportedInterfaceOrientations()
            view.window?.windowScene?.requestGeometryUpdate(
                .iOS(interfaceOrientations: supportedInterfaceOrientations)
            )
        } else {
            UIViewController.attemptRotationToDeviceOrientation()
        }
        return true
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(DmOrientationPlugin())
        bridge?.registerPluginInstance(DmBillingPlugin())
        guard let controller = webView?.configuration.userContentController else { return }
        controller.addUserScript(WKUserScript(source: "window.dmNativeRuntime=true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if let url = Bundle.main.url(forResource: "native-runtime", withExtension: "js"),
           let source = try? String(contentsOf: url, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }
    }
}

@objc(DmOrientationPlugin)
class DmOrientationPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DmOrientationPlugin"
    let jsName = "DmOrientation"
    let pluginMethods = [CAPPluginMethod(name: "setLandscape", returnType: CAPPluginReturnPromise)]

    @objc func setLandscape(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        DispatchQueue.main.async {
            let controller = self.bridge?.viewController as? MainViewController
            call.resolve(["managed": controller?.setGameLandscape(enabled) ?? false])
        }
    }
}
