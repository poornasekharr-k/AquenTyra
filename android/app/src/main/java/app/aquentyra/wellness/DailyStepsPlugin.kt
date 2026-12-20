package app.aquentyra.wellness

import android.app.Activity
import android.os.Bundle
import android.widget.TextView
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.ZonedDateTime
import kotlinx.coroutines.*

@CapacitorPlugin(name = "DailySteps")
class DailyStepsPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val permission = HealthPermission.getReadPermission(StepsRecord::class)

    @PluginMethod fun connect(call: PluginCall) = checkAccess(call, true)
    @PluginMethod fun readToday(call: PluginCall) = checkAccess(call, false)

    @ActivityCallback
    private fun permissionResult(call: PluginCall?, result: ActivityResult) {
        // Recheck the actual grant, including after a cancelled permission sheet.
        if (call != null) checkAccess(call, false)
    }

    private fun checkAccess(call: PluginCall, prompt: Boolean) {
        scope.launch {
            try {
                val status = HealthConnectClient.getSdkStatus(context)
                if (status != HealthConnectClient.SDK_AVAILABLE) {
                    reply(call, if (status == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED)
                        "update" else "unavailable")
                    return@launch
                }
                val client = HealthConnectClient.getOrCreate(context)
                if (permission !in client.permissionController.getGrantedPermissions()) {
                    if (prompt) {
                        val contract = PermissionController.createRequestPermissionResultContract()
                        startActivityForResult(call, contract.createIntent(activity, setOf(permission)), "permissionResult")
                    } else reply(call, "denied")
                    return@launch
                }
                val now = ZonedDateTime.now()
                val day = now.toLocalDate()
                val start = day.atStartOfDay(now.zone).toInstant()
                val end = now.toInstant()
                if (start >= end) {
                    reply(call, "empty")
                    return@launch
                }
                // Use Health Connect's aggregate so overlapping sources respect user priority.
                val result = client.aggregate(AggregateRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(start, end)
                ))
                val count = result[StepsRecord.COUNT_TOTAL]
                if (count == null) reply(call, "empty")
                else call.resolve(JSObject().apply {
                    put("status", "ok")
                    put("day", day.toString())
                    put("count", count)
                })
            } catch (e: CancellationException) {
                throw e
            } catch (_: SecurityException) {
                reply(call, "denied")
            } catch (_: Exception) {
                reply(call, "error")
            }
        }
    }

    private fun reply(call: PluginCall, status: String) {
        call.resolve(JSObject().apply { put("status", status) })
    }

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }
}

class StepPrivacyActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(TextView(this).apply {
            setPadding(56, 144, 56, 72)
            textSize = 19f
            text = """AQUENTYRA step privacy

With your permission we read today's total steps when the app is open. We use this to estimate walking distance and, for eligible adults, calories.

Only daily totals are saved to your signed-in wellness profile. We do not write to Health Connect or read routes.

Disconnect in Activity to stop syncing. You can also revoke access in Health Connect. Previously saved totals remain in your account."""
        })
    }
}
