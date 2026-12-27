package __APP_ID__;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.agesignals.AgeSignalsAccessRequest;
import com.google.android.play.agesignals.AgeSignalsManager;
import com.google.android.play.agesignals.AgeSignalsManagerFactory;
import com.google.android.play.agesignals.AgeSignalsRequest;
import com.google.android.play.agesignals.model.AgeSignalsStatus;

/**
 * Asks Google Play for the player's age group. Play only has an answer where a law asks for one; everywhere else this
 * resolves to nothing and the game carries on. The answer goes to the page once. It is not stored and not sent anywhere.
 */
@CapacitorPlugin(name = "LongfireAge")
public class AgePlugin extends Plugin {

    @PluginMethod
    public void ask(PluginCall call) {
        try {
            AgeSignalsManager manager = AgeSignalsManagerFactory.create(getContext().getApplicationContext());
            AgeSignalsAccessRequest request = AgeSignalsAccessRequest.builder().setActivity(getActivity()).build();
            manager
                .requestAgeSignalsAccess(request)
                .addOnSuccessListener(access -> {
                    Integer status = access.ageSignalsStatus();
                    if (status == null || status != AgeSignalsStatus.SHARED) answer(call, null);
                    else read(call, manager);
                })
                .addOnFailureListener(e -> answer(call, null));
        } catch (RuntimeException e) {
            answer(call, null);
        }
    }

    private void read(PluginCall call, AgeSignalsManager manager) {
        manager
            .checkAgeSignals(AgeSignalsRequest.builder().build())
            .addOnSuccessListener(result -> {
                Integer lower = result.ageLower();
                Integer upper = result.ageUpper();
                if (upper != null && upper < 18) answer(call, "minor");
                else answer(call, lower != null && lower >= 18 ? "adult" : null);
            })
            .addOnFailureListener(e -> answer(call, null));
    }

    private void answer(PluginCall call, String group) {
        JSObject out = new JSObject();
        out.put("group", group);
        call.resolve(out);
    }
}
