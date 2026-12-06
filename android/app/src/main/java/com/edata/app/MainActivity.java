package com.eDATA.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

public class MainActivity extends BridgeActivity {

    private static final String PREFS_NAME = "edata_system_bars";
    private static final String KEY_THEME = "theme_mode";
    private static final int DARK_BG = Color.parseColor("#0f172a");
    private static final int LIGHT_TOP_BG = Color.parseColor("#ffffff");
    private static final int LIGHT_BOTTOM_BG = Color.parseColor("#f4f7fb");

    private SystemBarBackgroundDrawable systemBarBg;

    private static class SystemBarBackgroundDrawable extends Drawable {
        private final Paint paint = new Paint();
        private int topColor;
        private int bottomColor;
        private int topInset;
        private int bottomInset;

        SystemBarBackgroundDrawable(int topColor, int bottomColor) {
            this.topColor = topColor;
            this.bottomColor = bottomColor;
            this.paint.setStyle(Paint.Style.FILL);
        }

        void setColors(int top, int bottom) {
            if (this.topColor != top || this.bottomColor != bottom) {
                this.topColor = top;
                this.bottomColor = bottom;
                invalidateSelf();
            }
        }

        void setInsets(int top, int bottom) {
            if (this.topInset != top || this.bottomInset != bottom) {
                this.topInset = top;
                this.bottomInset = bottom;
                invalidateSelf();
            }
        }

        @Override
        public void draw(@NonNull Canvas canvas) {
            Rect bounds = getBounds();
            paint.setColor(topColor);
            canvas.drawRect(bounds, paint);
            if (bottomInset > 0 && bottomColor != topColor) {
                paint.setColor(bottomColor);
                canvas.drawRect(
                    bounds.left,
                    Math.max(bounds.top, bounds.bottom - bottomInset),
                    bounds.right,
                    bounds.bottom,
                    paint
                );
            }
        }

        @Override
        public void setAlpha(int alpha) {
            paint.setAlpha(alpha);
            invalidateSelf();
        }

        @Override
        public void setColorFilter(@Nullable ColorFilter colorFilter) {
            paint.setColorFilter(colorFilter);
            invalidateSelf();
        }

        @Override
        @SuppressWarnings("deprecation")
        public int getOpacity() {
            return PixelFormat.OPAQUE;
        }
    }

    @CapacitorPlugin(name = "SystemBars")
    public static class SystemBarsPlugin extends Plugin {
        @PluginMethod
        public void setAppearance(PluginCall call) {
            String rawStatus = call.getString("statusBarColor");
            String statusBarColorStr = (rawStatus != null && !rawStatus.isEmpty()) ? rawStatus : "#0f172a";
            String rawNav = call.getString("navigationBarColor");
            String navigationBarColorStr = (rawNav != null && !rawNav.isEmpty()) ? rawNav : statusBarColorStr;
            boolean lightStatusBarIcons = Boolean.TRUE.equals(call.getBoolean("lightStatusBarIcons", false));
            boolean lightNavigationBarIcons = Boolean.TRUE.equals(call.getBoolean("lightNavigationBarIcons", lightStatusBarIcons));
            String theme = call.getString("theme");

            final int topColor;
            final int bottomColor;
            try {
                topColor = Color.parseColor(statusBarColorStr);
                bottomColor = Color.parseColor(navigationBarColorStr);
            } catch (IllegalArgumentException e) {
                call.reject("Invalid color hex string", e);
                return;
            }

            getBridge().executeOnMainThread(() -> {
                if (getActivity() instanceof MainActivity) {
                    ((MainActivity) getActivity()).applySystemBars(
                        topColor,
                        bottomColor,
                        lightStatusBarIcons,
                        lightNavigationBarIcons,
                        theme
                    );
                }
                call.resolve();
            });
        }
    }

    public void applySystemBars(
        int topColor,
        int bottomColor,
        boolean lightStatusIcons,
        boolean lightNavIcons,
        @Nullable String persistTheme
    ) {
        int effectiveBottomColor = (Build.VERSION.SDK_INT < Build.VERSION_CODES.O && lightNavIcons)
            ? DARK_BG
            : bottomColor;

        if (systemBarBg != null) {
            systemBarBg.setColors(topColor, effectiveBottomColor);
        }

        Window window = getWindow();
        if (window != null) {
            window.getDecorView().setBackgroundColor(topColor);
            WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(window, window.getDecorView());
            if (insetsController != null) {
                insetsController.setAppearanceLightStatusBars(lightStatusIcons);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    insetsController.setAppearanceLightNavigationBars(lightNavIcons);
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                window.setStatusBarContrastEnforced(false);
                window.setNavigationBarContrastEnforced(false);
            }
        }

        if ("light".equals(persistTheme) || "dark".equals(persistTheme)) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_THEME, persistTheme).apply();
        }
    }

    @CapacitorPlugin(name = "NativeNotifier")
    public static class NativeNotifierPlugin extends Plugin {
        @PluginMethod
        public void notify(PluginCall call) {
            String title = call.getString("title", "eData Alert");
            String body = call.getString("body", "");
            Context context = getContext();

            String channelId = "edata_main_channel";
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    channelId,
                    "eData Alerts",
                    NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Transaction and account alerts");
                channel.enableVibration(true);
                channel.enableLights(true);
                NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.createNotificationChannel(channel);
                }
            }

            Intent intent = new Intent(context, MainActivity.class);
            intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                (int) System.currentTimeMillis(),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0)
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

            NotificationManagerCompat manager = NotificationManagerCompat.from(context);
            try {
                manager.notify((int) System.currentTimeMillis(), builder.build());
            } catch (SecurityException ignored) {
            }

            call.resolve();
        }
    }

    @CapacitorPlugin(name = "InstallReferrer")
    public static class InstallReferrerPlugin extends Plugin {
        @PluginMethod
        public void getReferrerDetails(PluginCall call) {
            Context context = getContext();
            try {
                final com.android.installreferrer.api.InstallReferrerClient referrerClient =
                    com.android.installreferrer.api.InstallReferrerClient.newBuilder(context).build();
                referrerClient.startConnection(new com.android.installreferrer.api.InstallReferrerStateListener() {
                    @Override
                    public void onInstallReferrerSetupFinished(int responseCode) {
                        switch (responseCode) {
                            case com.android.installreferrer.api.InstallReferrerClient.InstallReferrerResponse.OK:
                                try {
                                    com.android.installreferrer.api.ReferrerDetails response = referrerClient.getInstallReferrer();
                                    String referrerUrl = response.getInstallReferrer();
                                    long clickTimestamp = response.getReferrerClickTimestampSeconds();
                                    long installTimestamp = response.getInstallBeginTimestampSeconds();
                                    referrerClient.endConnection();

                                    com.getcapacitor.JSObject ret = new com.getcapacitor.JSObject();
                                    ret.put("installReferrer", referrerUrl != null ? referrerUrl : "");
                                    ret.put("clickTimestamp", clickTimestamp);
                                    ret.put("installTimestamp", installTimestamp);
                                    ret.put("success", true);
                                    call.resolve(ret);
                                } catch (Exception e) {
                                    try { referrerClient.endConnection(); } catch (Exception ignored) {}
                                    com.getcapacitor.JSObject ret = new com.getcapacitor.JSObject();
                                    ret.put("installReferrer", "");
                                    ret.put("error", e.getMessage());
                                    ret.put("success", false);
                                    call.resolve(ret);
                                }
                                break;
                            default:
                                try { referrerClient.endConnection(); } catch (Exception ignored) {}
                                com.getcapacitor.JSObject ret = new com.getcapacitor.JSObject();
                                ret.put("installReferrer", "");
                                ret.put("responseCode", responseCode);
                                ret.put("success", false);
                                call.resolve(ret);
                                break;
                        }
                    }

                    @Override
                    public void onInstallReferrerServiceDisconnected() {
                    }
                });
            } catch (Exception e) {
                com.getcapacitor.JSObject ret = new com.getcapacitor.JSObject();
                ret.put("installReferrer", "");
                ret.put("error", e.getMessage());
                ret.put("success", false);
                call.resolve(ret);
            }
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeNotifierPlugin.class);
        registerPlugin(InstallReferrerPlugin.class);
        registerPlugin(SystemBarsPlugin.class);
        registerPlugin(com.codetrixstudio.capacitor.GoogleAuth.GoogleAuth.class);
        SplashScreen.installSplashScreen(this);

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean startLight = "light".equals(prefs.getString(KEY_THEME, "dark"));

        SystemBarStyle statusStyle = startLight
            ? SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
            : SystemBarStyle.dark(Color.TRANSPARENT);
        SystemBarStyle navStyle = (startLight && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
            ? SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
            : SystemBarStyle.dark(Color.TRANSPARENT);

        EdgeToEdge.enable(this, statusStyle, navStyle);
        super.onCreate(savedInstanceState);

        // Initialize high-priority notification channel for Android 8.0+
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                "edata_main_channel",
                "eData Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Transaction and account alerts");
            channel.enableVibration(true);
            channel.enableLights(true);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }

        int initialTop = startLight ? LIGHT_TOP_BG : DARK_BG;
        int initialBottom = startLight ? LIGHT_BOTTOM_BG : DARK_BG;
        systemBarBg = new SystemBarBackgroundDrawable(initialTop, initialBottom);

        // Apply edge-to-edge system bar, display cutout, and IME insets safely
        View contentView = findViewById(android.R.id.content);
        if (contentView != null) {
            contentView.setBackground(systemBarBg);
            ViewCompat.setOnApplyWindowInsetsListener(contentView, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout()
                    | WindowInsetsCompat.Type.ime()
                );
                systemBarBg.setInsets(bars.top, bars.bottom);
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
        }

        applySystemBars(initialTop, initialBottom, startLight, startLight, null);
    }
}
