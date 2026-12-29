package za.co.houtenhuiz.wordlay;

import android.app.Activity;

import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;

import java.nio.charset.StandardCharsets;

/** Finds and connects phones nearby over Bluetooth and Wi-Fi. One phone hosts, up to three join it. */
final class Radio {
    interface Events { void on(String event, String endpoint, String text, String code); }

    private static final String SERVICE = "za.co.houtenhuiz.wordlay";
    private final ConnectionsClient client;
    private final Events events;
    private String myName = "Player";

    Radio(Activity activity, Events events) {
        this.client = Nearby.getConnectionsClient(activity);
        this.events = events;
    }

    void host(String name) {
        myName = name;
        client.stopAdvertising();
        client.startAdvertising(name, SERVICE, lifecycle, new AdvertisingOptions.Builder().setStrategy(Strategy.P2P_STAR).build())
                .addOnFailureListener(this::failed);
    }

    void find(String name) {
        myName = name;
        client.stopDiscovery();
        client.startDiscovery(SERVICE, discovery, new DiscoveryOptions.Builder().setStrategy(Strategy.P2P_STAR).build())
                .addOnFailureListener(this::failed);
    }

    void ask(String endpoint) {
        client.requestConnection(myName, endpoint, lifecycle).addOnFailureListener(e -> {
            if (code(e) != ConnectionsStatusCodes.STATUS_ALREADY_CONNECTED_TO_ENDPOINT) events.on("no", endpoint, "", "");
        });
    }

    void accept(String endpoint) {
        client.acceptConnection(endpoint, payloads).addOnFailureListener(e -> events.on("no", endpoint, "", ""));
    }

    void reject(String endpoint) { client.rejectConnection(endpoint); }

    void send(String endpoint, String text) {
        client.sendPayload(endpoint, Payload.fromBytes(text.getBytes(StandardCharsets.UTF_8)));
    }

    /** Leaving one phone does not raise onDisconnected here, so tell the game ourselves. */
    void drop(String endpoint) {
        client.disconnectFromEndpoint(endpoint);
        events.on("off", endpoint, "", "");
    }

    void quiet() { client.stopDiscovery(); }

    void stop() {
        client.stopAdvertising();
        client.stopDiscovery();
        client.stopAllEndpoints();
    }

    private static int code(Exception e) { return e instanceof ApiException ? ((ApiException) e).getStatusCode() : -1; }

    private void failed(Exception e) {
        int c = code(e);
        if (c == ConnectionsStatusCodes.STATUS_ALREADY_ADVERTISING || c == ConnectionsStatusCodes.STATUS_ALREADY_DISCOVERING) return;
        events.on("error", "", "The phone could not start looking for others. Check that Bluetooth and Wi-Fi are on"
                + (android.os.Build.VERSION.SDK_INT <= 32 ? ", that Location is on," : "") + " and that Google Play services is up to date. (Code " + c + ")", "");
    }

    private final ConnectionLifecycleCallback lifecycle = new ConnectionLifecycleCallback() {
        @Override public void onConnectionInitiated(String endpoint, ConnectionInfo info) {
            events.on("want", endpoint, info.getEndpointName(), info.getAuthenticationDigits());
        }
        @Override public void onConnectionResult(String endpoint, ConnectionResolution result) {
            events.on(result.getStatus().isSuccess() ? "on" : "no", endpoint, "", "");
        }
        @Override public void onDisconnected(String endpoint) { events.on("off", endpoint, "", ""); }
    };

    private final EndpointDiscoveryCallback discovery = new EndpointDiscoveryCallback() {
        @Override public void onEndpointFound(String endpoint, DiscoveredEndpointInfo info) {
            if (SERVICE.equals(info.getServiceId())) events.on("found", endpoint, info.getEndpointName(), "");
        }
        @Override public void onEndpointLost(String endpoint) { events.on("gone", endpoint, "", ""); }
    };

    private final PayloadCallback payloads = new PayloadCallback() {
        @Override public void onPayloadReceived(String endpoint, Payload payload) {
            byte[] bytes = payload.getType() == Payload.Type.BYTES ? payload.asBytes() : null;
            if (bytes != null) events.on("data", endpoint, new String(bytes, StandardCharsets.UTF_8), "");
        }
        @Override public void onPayloadTransferUpdate(String endpoint, PayloadTransferUpdate update) { }
    };
}
