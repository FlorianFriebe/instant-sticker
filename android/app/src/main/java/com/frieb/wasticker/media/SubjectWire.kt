/** How the app and its helper process ([com.frieb.wasticker.SubjectRecognitionService]) hand pictures to each other. */
package com.frieb.wasticker.media

import android.graphics.Bitmap
import android.os.IBinder
import android.os.Parcel

/** What the recognition found; the masks have the size of the picture it got. */
class SubjectsFound(val foreground: Bitmap?, val subjects: List<SubjectParts.Part>)

/**
 * One call, [FIND]: the picture goes over, the masks come back. Android copies both into shared
 * memory, so neither process ever touches a picture of the other one.
 */
object SubjectWire {
  const val FIND = IBinder.FIRST_CALL_TRANSACTION
  private const val NAME = "com.frieb.wasticker.SubjectRecognition"

  /** [each]: every subject on its own as well, not only all of them together. */
  class Request(val picture: Bitmap, val each: Boolean, val timeoutS: Long)

  fun writeRequest(to: Parcel, request: Request) {
    to.writeInterfaceToken(NAME)
    to.writeInt(if (request.each) 1 else 0)
    to.writeLong(request.timeoutS)
    request.picture.writeToParcel(to, 0)
  }

  fun readRequest(from: Parcel): Request {
    from.enforceInterface(NAME)
    val each = from.readInt() == 1
    val timeoutS = from.readLong()
    return Request(Bitmap.CREATOR.createFromParcel(from), each, timeoutS)
  }

  /** [found] = null: the recognition is not available right now. */
  fun writeReply(to: Parcel, found: SubjectsFound?) {
    to.writeNoException()
    to.writeInt(if (found == null) 0 else 1)
    if (found == null) return
    writeBitmap(to, found.foreground)
    to.writeInt(found.subjects.size)
    found.subjects.forEach {
      to.writeInt(it.left)
      to.writeInt(it.top)
      it.mask.writeToParcel(to, 0)
    }
  }

  /** Throws what the helper threw, if it did. */
  fun readReply(from: Parcel): SubjectsFound? {
    from.readException()
    if (from.readInt() == 0) return null
    val foreground = readBitmap(from)
    val subjects = List(from.readInt()) {
      SubjectParts.Part(from.readInt(), from.readInt(), Bitmap.CREATOR.createFromParcel(from))
    }
    return SubjectsFound(foreground, subjects)
  }

  private fun writeBitmap(to: Parcel, bmp: Bitmap?) {
    to.writeInt(if (bmp == null) 0 else 1)
    bmp?.writeToParcel(to, 0)
  }

  private fun readBitmap(from: Parcel): Bitmap? =
    if (from.readInt() == 0) null else Bitmap.CREATOR.createFromParcel(from)
}
