import { create } from "zustand";
import {
  persist,
  createJSONStorage,
} from "zustand/middleware";

import {
  createInitialConfiguration,
} from "../utils/productConfiguration";

const useConfigurationStore = create(
  persist(
    (set, get) => ({
      configurations: {},
      activeProductId: null,

      initializeProduct: (product) => {
        const existing =
          get().configurations[product.id];

        if (existing) {
          set({
            activeProductId: product.id,
          });

          return existing;
        }

        const configuration =
          createInitialConfiguration(product);

        set((state) => ({
          activeProductId: product.id,

          configurations: {
            ...state.configurations,
            [product.id]: configuration,
          },
        }));

        return configuration;
      },

      updateConfiguration: (
        productId,
        updates
      ) => {
        set((state) => {
          const current =
            state.configurations[productId];

          if (!current) return state;

          return {
            configurations: {
              ...state.configurations,

              [productId]: {
                ...current,
                ...updates,
              },
            },
          };
        });
      },

      updateOption: (
        productId,
        optionId,
        valueId
      ) => {
        set((state) => {
          const current =
            state.configurations[productId];

          if (!current) return state;

          const options = current.options.filter(
            (item) =>
              item.optionId !== optionId
          );

          if (valueId) {
            options.push({
              optionId,
              valueId,
            });
          }

          return {
            configurations: {
              ...state.configurations,

              [productId]: {
                ...current,
                options,
              },
            },
          };
        });
      },

      resetConfiguration: (product) => {
        set((state) => ({
          configurations: {
            ...state.configurations,

            [product.id]:
              createInitialConfiguration(product),
          },
        }));
      },

      removeConfiguration: (productId) => {
        set((state) => {
          const configurations = {
            ...state.configurations,
          };

          delete configurations[productId];

          return {
            configurations,

            activeProductId:
              state.activeProductId === productId
                ? null
                : state.activeProductId,
          };
        });
      },

      clearConfigurations: () =>
        set({
          configurations: {},
          activeProductId: null,
        }),
    }),

    {
      name: "printforge-product-configurations",

      storage: createJSONStorage(
        () => sessionStorage
      ),

      partialize: (state) => ({
        configurations: state.configurations,
        activeProductId: state.activeProductId,
      }),
    }
  )
);

export default useConfigurationStore;