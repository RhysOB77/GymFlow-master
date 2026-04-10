// themed-dropdown.tsx
import { useThemeColor } from '@/hooks/use-theme-color';
import { Picker } from '@react-native-picker/picker';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

export type DropdownItem = { label: string; value: string };

export type ThemedDropdownProps = {
  value: string;
  onValueChange: (value: string) => void;
  items: DropdownItem[];
  style?: any;
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

export function ThemedDropdown({
  value,
  onValueChange,
  items,
  style,
  lightColor,
  darkColor,
}: ThemedDropdownProps) {
    const textColor = useThemeColor({ light: '#000', dark: '#FFF' }, 'text');
    const backgroundColor = useThemeColor(
      { light: '#FFF', dark: '#1c1c1e' },
      'background'
    );
    const borderColor = useThemeColor({}, 'border');

  return (
    <View style={[styles.wrapper, { color: textColor, backgroundColor, borderColor }, style]}>
      <Picker
        style={[styles.picker, { color: textColor, 
          backgroundColor,
          borderColor,}]}
        selectedValue={value}
        onValueChange={onValueChange}
        dropdownIconColor={textColor}
      >
        {items.map((item) => (
          <Picker.Item key={item.value} label={item.label} value={item.value} color={textColor} />
        ))}
      </Picker>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1,
    borderRadius: 8,
    marginVertical: 4,
    overflow: 'hidden',
    marginTop: 10,
  },
  picker: {
    height: Platform.OS === 'ios' ? 200 : 50,
    paddingHorizontal: 12,
    fontSize: 16,
  },
});
