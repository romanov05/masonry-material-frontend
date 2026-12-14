/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface MasonryMaterialResponse {
  /** @example 12 */
  id: number;
  /** @example "Клинкерный кирпич М400" */
  name: string;
  /** @example "Облицовочный клинкерный кирпич для наружных стен" */
  shortDescription: string | null;
  /**
   * @minLength 50
   * @maxLength 100
   * @example "Dark brown clinker facing brick with a rough textured surface for facades."
   */
  shortDescriptionEn: string | null;
  /** @example "http://localhost:9000/masonry-material-media/masonry-material-image-<uuid>.png" */
  imageUrl: string;
  /** @example "http://localhost:9000/masonry-material-media/masonry-material-video-<uuid>.mp4" */
  videoUrl: string;
  /**
   * Раствор на 1 м³ кладки, м³
   * @example 0.23
   */
  mortarPerM3: number | null;
  /**
   * Расход, шт./м³
   * @example 394
   */
  consumptionPerM3: number | null;
  /** @format date-time */
  createdAt: string;
  /** @format date-time */
  publishedAt: string | null;
  /** 1 — создатель услуги совпадает с текущим пользователем */
  isMine: 0 | 1;
  /** @example 1 */
  likesCount: number;
  /** 1 — текущий пользователь поставил лайк */
  isLiked: 0 | 1;
}

export interface MasonryMaterialPageResponse {
  data: MasonryMaterialResponse[];
  /** @example 112540 */
  total: number;
  /** @example 1 */
  page: number;
  /** @example 24 */
  limit: number;
}

export interface PublishMasonryMaterialDto {
  /**
   * @minLength 10
   * @maxLength 2000
   * @example "Облицовочный клинкерный кирпич для наружных стен"
   */
  shortDescription: string;
  /**
   * Краткое описание на английском для поиска по фото
   * @minLength 50
   * @maxLength 100
   */
  shortDescriptionEn?: string;
  /**
   * Раствор на 1 м³ кладки, м³
   * @min 0.001
   * @max 999.999
   * @example 0.23
   */
  mortarPerM3: number;
  /**
   * Расход, шт./м³
   * @min 1
   * @max 100000
   * @example 394
   */
  consumptionPerM3: number;
}

export interface LikeMasonryMaterialDto {
  /**
   * 1 — поставить лайк, 0 — отменить
   * @example 1
   */
  value: 0 | 1;
}

export interface RegisterMasonryMaterialUserDto {
  /**
   * @minLength 3
   * @maxLength 100
   * @example "Иван Петров"
   */
  fullName: string;
  /**
   * @minLength 6
   * @maxLength 72
   * @example "secret123"
   */
  password: string;
}

export interface MasonryMaterialUserResponse {
  /** @example 3 */
  id: number;
  /** @example "Иван Петров" */
  fullName: string;
}

export interface LoginMasonryMaterialUserDto {
  /** @example "Иван Петров" */
  fullName: string;
  /** @example "secret123" */
  password: string;
}

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title Masonry material API
 * @version 1.0
 * @contact
 *
 * Расчет расхода строительных материалов для кладки стен
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  masonryMaterials = {
    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name GetList
     * @summary Первые 24 опубликованные услуги с фильтром по расходу
     * @request GET:/api/masonry-materials
     */
    getList: (
      query?: {
        /**
         * Максимальный расход, шт./м³
         * @example 200
         */
        maxConsumption?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialResponse[], void>({
        path: `/api/masonry-materials`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name Create
     * @summary Создание черновика, создатель берётся из сессии
     * @request POST:/api/masonry-materials
     * @secure
     */
    create: (
      data: {
        /** @example "Клинкерный кирпич М400" */
        name: string;
        /** @format binary */
        image: File;
        /** @format binary */
        video: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialResponse, void>({
        path: `/api/masonry-materials`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name GetPage
     * @summary Страница опубликованных услуг с фильтром по расходу
     * @request GET:/api/masonry-materials/page
     */
    getPage: (
      query?: {
        /**
         * Максимальный расход, шт./м³
         * @example 200
         */
        maxConsumption?: number;
        /**
         * @min 1
         * @max 1000000
         * @default 1
         */
        page?: number;
        /**
         * @min 1
         * @max 100
         * @default 24
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialPageResponse, void>({
        path: `/api/masonry-materials/page`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name PrepareFeed
     * @summary Подготовить случайный пакет ленты для текущего браузера
     * @request POST:/api/masonry-materials/feed/session
     */
    prepareFeed: (params: RequestParams = {}) =>
      this.request<void, any>({
        path: `/api/masonry-materials/feed/session`,
        method: "POST",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name GetFeed
     * @summary Выбранная по id или следующая случайная карточка ленты
     * @request GET:/api/masonry-materials/feed
     */
    getFeed: (
      query?: {
        /**
         * id текущей услуги; можно не указывать только вместе с next=true
         * @example 12
         */
        id?: number;
        /**
         * true — следующая карточка в сессии; без id — первая в пакете
         * @example true
         */
        next?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialResponse, void>({
        path: `/api/masonry-materials/feed`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name GetDraft
     * @summary Черновик текущего пользователя
     * @request GET:/api/masonry-materials/draft
     * @secure
     */
    getDraft: (params: RequestParams = {}) =>
      this.request<MasonryMaterialResponse, void>({
        path: `/api/masonry-materials/draft`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name Publish
     * @summary Публикация своего черновика
     * @request PUT:/api/masonry-materials/{id}/publish
     * @secure
     */
    publish: (
      id: number,
      data: PublishMasonryMaterialDto,
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialResponse, void>({
        path: `/api/masonry-materials/${id}/publish`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name Remove
     * @summary Удаление своей услуги (soft delete)
     * @request DELETE:/api/masonry-materials/{id}
     * @secure
     */
    remove: (id: number, params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/masonry-materials/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Кладочные материалы
     * @name SetLike
     * @summary Поставить (1) или снять (0) лайк
     * @request POST:/api/masonry-materials/{id}/like
     * @secure
     */
    setLike: (
      id: number,
      data: LikeMasonryMaterialDto,
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialResponse, void>({
        path: `/api/masonry-materials/${id}/like`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  users = {
    /**
     * No description
     *
     * @tags Пользователи
     * @name Register
     * @summary Регистрация пользователя
     * @request POST:/api/users/register
     */
    register: (
      data: RegisterMasonryMaterialUserDto,
      params: RequestParams = {},
    ) =>
      this.request<MasonryMaterialUserResponse, void>({
        path: `/api/users/register`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Пользователи
     * @name Login
     * @summary Аутентификация: создаёт сессию и ставит куку masonry-material-session-id
     * @request POST:/api/users/login
     */
    login: (data: LoginMasonryMaterialUserDto, params: RequestParams = {}) =>
      this.request<MasonryMaterialUserResponse, void>({
        path: `/api/users/login`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Пользователи
     * @name GetCurrentUser
     * @summary Пользователь текущей сессии
     * @request GET:/api/users/me
     * @secure
     */
    getCurrentUser: (params: RequestParams = {}) =>
      this.request<MasonryMaterialUserResponse, void>({
        path: `/api/users/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Пользователи
     * @name Logout
     * @summary Выход: удаляет сессию и куку
     * @request POST:/api/users/logout
     * @secure
     */
    logout: (params: RequestParams = {}) =>
      this.request<void, void>({
        path: `/api/users/logout`,
        method: "POST",
        secure: true,
        ...params,
      }),
  };
}
