// Staged for a future iOS target. No iOS plugin is registered yet.
import Foundation
import HealthKit

final class HealthKitSteps {
    private let store = HKHealthStore()
    private let steps = HKQuantityType.quantityType(forIdentifier: .stepCount)!

    // Invoke only from an explicit Connect action. Completion does not
    // establish read authorization. HealthKit masks denied reads as no data.
    func requestReadAccess() async throws {
        guard HKHealthStore.isHealthDataAvailable() else { throw StepError.unavailable }
        try await store.requestAuthorization(toShare: [], read: [steps])
    }

    enum StepError: Error { case unavailable }

    func readToday() async throws -> (day: String, count: Int)? {
        guard HKHealthStore.isHealthDataAvailable() else { throw StepError.unavailable }
        let now = Date()
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        let start = calendar.startOfDay(for: now)
        let predicate = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
        let day = String(format: "%04d-%02d-%02d", calendar.component(.year, from: now),
                         calendar.component(.month, from: now), calendar.component(.day, from: now))
        return try await withCheckedThrowingContinuation { continuation in
            let query = HKStatisticsQuery(quantityType: steps, quantitySamplePredicate: predicate,
                                          options: .cumulativeSum) { _, result, error in
                if let error = error {
                    continuation.resume(throwing: error)
                } else if let value = result?.sumQuantity()?.doubleValue(for: .count()) {
                    continuation.resume(returning: (day, Int(value)))
                } else {
                    continuation.resume(returning: nil)
                }
            }
            store.execute(query)
        }
    }
}
