import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import jsQR from 'jsqr';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Button,
  ConfirmSheet,
  FilterChip,
  ListRow,
  MessageState,
  QrCode,
  Segments,
  SuccessScreen,
  TabBar,
  TextField,
  Toggle,
} from '../src';

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, bottom: 34, left: 0, right: 0 },
};
const show = (element: ReactElement) =>
  render(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>);

test('a button does nothing while it is loading or disabled', async () => {
  const onPress = jest.fn();
  await show(
    <>
      <Button title="Pay" onPress={onPress} loading />
      <Button title="Save" onPress={onPress} disabled />
      <Button title="Go" onPress={onPress} />
    </>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Pay' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(onPress).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Go' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the tab bar marks the active tab and reports the one pressed', async () => {
  const onSelect = jest.fn();
  await show(
    <TabBar
      activeKey="home"
      onSelect={onSelect}
      items={[
        { key: 'home', label: 'Home', icon: 'home' },
        { key: 'services', label: 'Services', icon: 'grid' },
      ]}
    />,
  );
  expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Services' })).not.toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Services' }));
  expect(onSelect).toHaveBeenCalledWith('services');
});

test('the success screen shows only the parts it is given', async () => {
  const onPress = jest.fn();
  await show(<SuccessScreen title="Booked" primary={{ label: 'View booking', onPress }} />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'View booking' }));
  expect(onPress).toHaveBeenCalled();
});

test('closing a confirm sheet keeps things as they are', async () => {
  const onKeep = jest.fn();
  const onConfirm = jest.fn();
  await show(
    <ConfirmSheet
      visible
      title="Cancel booking?"
      message="The court goes back on sale."
      closeLabel="Close"
      keepLabel="Keep booking"
      confirmLabel="Cancel booking"
      onKeep={onKeep}
      onConfirm={onConfirm}
    />,
  );
  await fireEvent.press(screen.getByLabelText('Close'));
  await fireEvent.press(screen.getByLabelText('Keep booking'));
  expect(onKeep).toHaveBeenCalledTimes(2);
  expect(onConfirm).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('Cancel booking'));
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test('a password can be shown and hidden, and its error is announced', async () => {
  await show(
    <TextField
      label="Password"
      defaultValue="secret"
      reveal={{ show: 'Show password', hide: 'Hide password' }}
      error="Wrong password"
    />,
  );
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByLabelText('Show password'));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);
  expect(screen.getByRole('alert')).toHaveTextContent('Wrong password');
});

test('a toggle reports the new value', async () => {
  const onChange = jest.fn();
  await show(<Toggle label="Push" value={false} onChange={onChange} />);
  await fireEvent.press(screen.getByRole('switch', { name: 'Push' }));
  expect(onChange).toHaveBeenCalledWith(true);
});

test('a row is a button only when it can be pressed', async () => {
  await show(
    <>
      <ListRow title="Read only" />
      <ListRow title="Alia" value="97%" valueLabel="Attendance" onPress={() => {}} />
    </>,
  );
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByLabelText('Alia, Attendance 97%')).toBeOnTheScreen();
});

test('retry on an error state works', async () => {
  const onPress = jest.fn();
  await show(<MessageState title="Offline" action={{ label: 'Try again', onPress }} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(onPress).toHaveBeenCalled();
});

test('small chips still have a 44 point target', async () => {
  await show(<FilterChip label="All" selected onPress={() => {}} />);
  const style = StyleSheet.flatten(screen.getByRole('button', { name: 'All' }).props.style);
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
});

test('a scanner can read the drawn QR code', async () => {
  const code = 'SPX-7K2M-9QHD-4TXA-B8RN';
  await show(<QrCode value={code} size={200} label="Visitor pass" />);
  const picture = screen.getByLabelText('Visitor pass');
  const drawing = JSON.stringify(screen.toJSON());
  const side = Number(/"vbWidth":(\d+)/.exec(drawing)?.[1]);
  const scale = 4;
  const width = side * scale;
  const pixels = new Uint8ClampedArray(width * width * 4).fill(255);
  for (const [, x, y] of drawing.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const at = ((Number(y) * scale + dy) * width + Number(x) * scale + dx) * 4;
        pixels.fill(0, at, at + 3);
      }
    }
  }
  expect(jsQR(pixels, width, width)?.data).toBe(code);
  expect(picture).toBeOnTheScreen();
});

test('segments show the chosen option and report another one', async () => {
  const onChange = jest.fn();
  await show(
    <Segments
      label="Side"
      options={[
        { value: 'LEFT', label: 'Left' },
        { value: 'RIGHT', label: 'Right' },
      ]}
      value="LEFT"
      onChange={onChange}
    />,
  );
  expect(screen.getByRole('radio', { name: 'Left' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Right' })).not.toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Right' }));
  expect(onChange).toHaveBeenCalledWith('RIGHT');
});
