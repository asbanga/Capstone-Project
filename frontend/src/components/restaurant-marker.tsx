/**
 * Restaurant Marker
 *
 * Displays a restaurant icon inside a circular container
 * for use as a custom map marker.
 *
 * Currently uses a fixed icon, color, and position.
 * This component handles presentation only and does
 * not retrieve restaurant data or make API requests.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { View, StyleSheet } from 'react-native';

export default function RestaurantMarker() {
    return (
        <View style={styles.container}>
            <Ionicons style={{
                textAlign: 'center', top: 5
            }} name="restaurant-outline" size={20} color={'#E74c3c'}></Ionicons>
        </View>
    )
};

const styles = StyleSheet.create({
    container: {
        width: 30,
        height: 30,
        borderRadius: 50,
        backgroundColor: '#ECF0F1',
        position: 'absolute',
        left: 10,
        top: 8,
    }
})
