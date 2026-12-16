/** Checks the editor's visible export-quality options and their saved values. */
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ExportQualityRow } from '../../components/Settings/ExportQualityRow';
import { WaStickerBridge } from '../../native/waSticker';
import { ThemeProvider } from '../../ThemeContext';

describe('Export-Qualität', () => {
  it('defaults to Normal for an unknown setting and saves the chosen priority', async () => {
    const read = jest.spyOn(WaStickerBridge, 'getAppValue').mockResolvedValue('unknown');
    const write = jest.spyOn(WaStickerBridge, 'setAppValue').mockResolvedValue(undefined);
    try {
      await render(<ThemeProvider><ExportQualityRow /></ThemeProvider>);
      expect(screen.getByRole('button', { name: 'Normal', selected: true })).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Scharf' }));
      expect(write).toHaveBeenCalledWith('exportQuality', 'sharp');
      expect(screen.getByRole('button', { name: 'Scharf', selected: true })).toBeTruthy();
    } finally {
      read.mockRestore();
      write.mockRestore();
    }
  });
});
