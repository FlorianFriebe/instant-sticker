package com.frieb.wasticker.packs.sync

import android.content.Context
import android.content.Intent
import com.google.android.gms.auth.GoogleAuthUtil
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Tasks
import java.util.concurrent.TimeUnit

/**
 * Google-Drive-Sync: the access token for the hidden app folder ("drive.appdata", nothing else
 * of the person's Drive). The Google Cloud project knows the app by package name and signing
 * SHA-1, so no client id is in the code. The first time Google shows its consent dialog
 * ([AuthorizationResult.hasResolution]); later calls return a token silently.
 */
object DriveAuth {
  private const val SCOPE = "https://www.googleapis.com/auth/drive.appdata"

  private fun request(): AuthorizationRequest =
    AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(SCOPE))).build()

  /** Starts the authorization; the result may still need the consent dialog. */
  fun authorize(context: Context) = Identity.getAuthorizationClient(context).authorize(request())

  /** Reads the result of the consent dialog. */
  fun fromIntent(context: Context, data: Intent?): AuthorizationResult =
    Identity.getAuthorizationClient(context).getAuthorizationResultFromIntent(data)

  /** A token without any dialog, or null when the person has to agree (again). Blocking. */
  fun silentToken(context: Context): String? {
    val result = Tasks.await(authorize(context), 30, TimeUnit.SECONDS)
    return if (result.hasResolution()) null else result.accessToken
  }

  /** Drops a token Google rejected, so the next [silentToken] gets a fresh one. Blocking. */
  fun clearToken(context: Context, token: String) {
    runCatching { GoogleAuthUtil.clearToken(context, token) }
  }
}
