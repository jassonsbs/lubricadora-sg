export type FilterRole = "OIL" | "AIR" | "CABIN" | "FUEL" | (string & {});

/**
 * English Standard (según el contrato que compartiste):
 * - LUBRICANTS
 * - FILTERS
 * - HARDWARE (Pernos y Tornillería)
 * - ADDITIVES_CHEMICALS
 * - SPARE_PARTS
 * - ELECTRICAL (Eléctrico)
 * - CLEANING_ACCESSORIES
 *
 * Nota: en el backend (`Product.attributes`) llega como `unknown` desde Prisma.
 * Además, aunque el ejemplo use strings para legibilidad, tipamos algunos campos
 * "normalmente numéricos" como `number | string` para que una migración
 * guarde `Number` y siga siendo compatible con el estándar.
 */
export type ProductAttributes =
  | {
      category: "LUBRICANTS" | "Lubricantes";
      attributes: {
        viscosity?: string;
        baseType?: string;
        containerSize?: string;
        useType?: string;
      };
    }
  | {
      category: "FILTERS" | "Filtros";
      attributes: {
        filterCategory?: "Oil" | "Air" | "Fuel" | "Cabin" | string;
        oemCode?: string;
        crossReference?: string;
        compatibleBrands?: string[];
      };
    }
  | {
      category: "HARDWARE" | "PERNOS" | "Pernos";
      attributes: {
        size?: number | string;
        threadPitch?: number | string;
        length?: number | string;
        grade?: string;
        headType?: string;
      };
    }
  | {
      category: "ADDITIVES_CHEMICALS" | "Aditivos" | "Aditivos y Químicos";
      attributes: {
        function?: string;
        application?: string;
        volume?: string | { value: number; unit: string };
        useType?: string;
      };
    }
  | {
      category: "SPARE_PARTS";
      attributes: {
        compatibility?: string;
        position?: string;
        techSpecs?: string;
        subSystem?: string;
      };
    }
  | {
      category: "ELECTRICAL" | "Eléctrico";
      attributes: {
        compatibility?: string;
        position?: string;
        techSpecs?: string;
        subSystem?: string;
      };
    }
  | {
      category: "CLEANING_ACCESSORIES";
      attributes: {
        saleFormat?: string;
        material?: string;
        scent?: string;
      };
    };

