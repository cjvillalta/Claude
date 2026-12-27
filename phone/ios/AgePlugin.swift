import Capacitor
import DeclaredAgeRange
import UIKit

/// Asks the App Store for the player's age range, only where the system says a law applies. The answer goes to the page
/// once. It is not stored and not sent anywhere. On older phones, and wherever nobody has to ask, it resolves to nothing.
@objc(AgePlugin)
public class AgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AgePlugin"
    public let jsName = "LongfireAge"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise)]

    @objc func ask(_ call: CAPPluginCall) {
        guard #available(iOS 26.2, *) else { return call.resolve([:]) }
        Task { @MainActor in
            guard let screen = self.bridge?.viewController,
                  (try? await AgeRangeService.shared.isEligibleForAgeFeatures) == true,
                  let response = try? await AgeRangeService.shared.requestAgeRange(ageGates: 18, in: screen),
                  case let .sharing(range) = response
            else { return call.resolve([:]) }
            if let upper = range.upperBound, upper < 18 { return call.resolve(["group": "minor"]) }
            call.resolve(["group": "adult"])
        }
    }
}
