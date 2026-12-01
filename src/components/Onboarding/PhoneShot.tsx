import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Illustration } from '../../theme';

/** Stylised dark app screenshot with an orange subject, filling its parent. */
export function PhoneShot() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.screen]}>
      <View style={[styles.bar, styles.top]} />
      <View style={[styles.bar, styles.bottom]} />
      <View style={styles.dots}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
      <View style={styles.subject}>
        <View style={styles.head} />
        <View style={styles.body} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: Illustration.screen },
  bar: { position: 'absolute', left: 0, right: 0, backgroundColor: Illustration.screenBar },
  top: { top: 0, height: '13%' },
  bottom: { bottom: 0, height: '15%' },
  dots: { position: 'absolute', right: '4%', top: '40%', width: '7%', gap: 10 },
  dot: { aspectRatio: 1, borderRadius: 999, backgroundColor: Illustration.screenDot },
  subject: {
    position: 'absolute',
    left: '14%',
    right: '14%',
    top: '24%',
    bottom: '26%',
    borderRadius: 10,
    backgroundColor: Illustration.subject,
    overflow: 'hidden',
  },
  head: {
    position: 'absolute',
    left: '30%',
    top: '22%',
    width: '40%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: Illustration.subjectHead,
  },
  body: {
    position: 'absolute',
    left: '18%',
    right: '18%',
    bottom: 0,
    height: '34%',
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    backgroundColor: Illustration.subjectBody,
  },
});
