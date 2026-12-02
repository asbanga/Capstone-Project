// RESTAURANT MARKER
// TODO: Create the reusable map marker for a restaurant.
// Use the restaurant data supplied by the map screen.
// This component should contain presentation logic only.

import {Ionicons} from '@react-native-vector-icons/ionicons'
import { View, StyleSheet } from 'react-native';
import type {ComponentProps} from 'react';
import {Marker} from 'react-native-maps';



export const RestaurantMarker = (props: ComponentProps<typeof Marker>) => (
    
<Marker {...props}>
    <View style = {styles.container}>
            <Ionicons style = {{textAlign: 'center', top: 5
            }}name="restaurant-outline" size={20} color={'#E74c3c'}></Ionicons>
    </View>
</Marker>
    
);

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


