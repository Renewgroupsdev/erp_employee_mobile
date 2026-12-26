import React, { memo } from 'react';
import { FlatList, Image, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseIcon } from '../../../../shared/icons/Icons';
import { ChatFile } from '../../model/chat.types';

export interface OpenPhotos {
  photos: ChatFile[];
  index: number;
}

const Body = ({ photos, index, onClose }: OpenPhotos & { onClose: () => void }) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <FlatList
        data={photos}
        keyExtractor={(f, i) => `${f.uri}-${i}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={index}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View style={{ width, height }}>
            <Image source={{ uri: item.uri }} resizeMode="contain" style={StyleSheet.absoluteFill} />
            <Text style={[styles.name, { bottom: insets.bottom + 24 }]} numberOfLines={1}>
              {photos.length > 1 ? `${i + 1} / ${photos.length}   ` : ''}
              {item.name}
            </Text>
          </View>
        )}
      />
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close photo" style={[styles.close, { top: insets.top + 12 }]}>
        <CloseIcon color="#FFFFFF" size={24} />
      </Pressable>
    </View>
  );
};

/** Full-screen photos of one message. Swipe for the next one. */
const PhotoViewer = ({ open, onClose }: { open: OpenPhotos | null; onClose: () => void }) => (
  <Modal visible={open !== null} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
    <SafeAreaProvider>{open ? <Body {...open} onClose={onClose} /> : null}</SafeAreaProvider>
  </Modal>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  close: { position: 'absolute', right: 16, width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(60,60,60,0.75)' },
  name: { position: 'absolute', left: 24, right: 24, textAlign: 'center', fontSize: 13, color: '#FFFFFF' },
});

export default memo(PhotoViewer);
