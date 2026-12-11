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
        bridge?.registerPluginInstance(DmPdfExportPlugin())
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

@objc(DmPdfExportPlugin)
class DmPdfExportPlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "DmPdfExportPlugin"
    let jsName = "DmPdfExport"
    let pluginMethods = [CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise)]
    private var pending: (call: CAPPluginCall, directory: URL)?

    @objc func save(_ call: CAPPluginCall) {
        guard let filename = call.getString("filename"),
              filename.range(of: #"^[A-Za-z0-9-]{1,100}\.pdf$"#, options: .regularExpression) != nil,
              let base64 = call.getString("data"), base64.count <= 32_000_000,
              let pdf = Data(base64Encoded: base64), pdf.starts(with: "%PDF-".utf8) else {
            call.reject("Invalid PDF")
            return
        }
        let files = FileManager.default
        let directory = files.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        let file = directory.appendingPathComponent(filename)
        do {
            try files.createDirectory(at: directory, withIntermediateDirectories: true)
            try pdf.write(to: file, options: .atomic)
        } catch {
            try? files.removeItem(at: directory)
            call.reject("Could not prepare PDF")
            return
        }
        DispatchQueue.main.async {
            guard self.pending == nil, let controller = self.bridge?.viewController,
                  controller.presentedViewController == nil, controller.viewIfLoaded?.window != nil else {
                try? files.removeItem(at: directory)
                call.reject("Could not open the save dialog")
                return
            }
            let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
            self.pending = (call, directory)
            picker.delegate = self
            controller.present(picker, animated: true)
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finish(saved: !urls.isEmpty)
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finish(saved: false)
    }

    private func finish(saved: Bool) {
        guard let pending else { return }
        self.pending = nil
        try? FileManager.default.removeItem(at: pending.directory)
        pending.call.resolve(["saved": saved, "cancelled": !saved])
    }
}
