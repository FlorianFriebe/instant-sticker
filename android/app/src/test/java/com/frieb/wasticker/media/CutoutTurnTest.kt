package com.frieb.wasticker.media

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger

class CutoutTurnTest {
  @Test
  fun neverTwoJobsAtOnceButAJobMayAskAgain() {
    val running = AtomicInteger()
    val most = AtomicInteger()
    val done = AtomicInteger()
    val pool = Executors.newFixedThreadPool(4)
    repeat(8) {
      pool.execute {
        CutoutTurn.take {
          most.accumulateAndGet(running.incrementAndGet(), ::maxOf)
          Thread.sleep(5)
          CutoutTurn.take { done.incrementAndGet() }
          running.decrementAndGet()
        }
      }
    }
    pool.shutdown()
    pool.awaitTermination(10, TimeUnit.SECONDS)
    assertEquals(1, most.get())
    assertEquals(8, done.get())
  }
}
