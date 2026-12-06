import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/theme";

/** نافذة من تحت الشاشة (تأكيد الحذف، تغيير الخامة) */
export function Sheet({ open, onClose, label, children, padded = true }: { open: boolean; onClose: () => void; label: string; children: ReactNode; padded?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="إغلاق" role="button" />
        <View
          role="dialog"
          aria-modal
          accessibilityLabel={label}
          style={[styles.panel, { backgroundColor: c.ground, paddingBottom: insets.bottom + (padded ? 16 : 0) }]}
        >
          <ScrollView contentContainerStyle={padded ? styles.pad : undefined} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", direction: "rtl" },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,11,24,0.55)" },
  panel: { maxHeight: "88%", borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  pad: { padding: 18, gap: 12 },
});
